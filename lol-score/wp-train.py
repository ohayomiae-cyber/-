#!/usr/bin/env python3
# 승리 확률 나무 모델(v3) 학습: .cache/wp-rows.csv → .cache/wp-trees.json   (pip install lightgbm numpy)
#   python3 wp-train.py [--final]   기본: 1묶음(20%)을 검증으로 빼고 시간대별 정확도 출력 / --final: 전체로 학습해 저장
import sys, json, numpy as np, lightgbm as lgb
final = '--final' in sys.argv
D = np.genfromtxt('.cache/wp-rows.csv', delimiter=',', names=True)
cols = [c for c in D.dtype.names if c not in ('game', 'fold', 'tier', 'y')]
X = np.vstack([D[c] for c in cols]).T.astype(np.float32); y = D['y']; fold = D['fold']; mins = D['min']
P = dict(objective='binary', learning_rate=0.05, num_leaves=31, min_data_in_leaf=200, feature_fraction=0.8, bagging_fraction=0.8, bagging_freq=1, lambda_l2=5.0, verbose=-1, num_threads=4)
def sym(m, Xs):  # 양 팀 관점 평균으로 대칭 강제: 같은 시각 두 행(우리/상대)은 연속해서 들어 있음
    p = m.predict(Xs); return (p[0::2] + (1 - p[1::2])) / 2
if not final:
    tr, te = fold != 4, fold == 4
    m = lgb.train(P, lgb.Dataset(X[tr], y[tr]), num_boost_round=2000, valid_sets=[lgb.Dataset(X[te], y[te])], callbacks=[lgb.early_stopping(100, verbose=False)])
    p = sym(m, X[te]); yt = y[te][0::2]; mt = mins[te][0::2]
    print('트리 수', m.best_iteration, '· 검증 로그손실', round(float(-np.mean(yt * np.log(p) + (1 - yt) * np.log(1 - p))), 4), '· 전체 정확도', round(float(np.mean((p > .5) == yt)) * 100, 1))
    for a, b in [(5, 10), (10, 15), (15, 20), (20, 25), (25, 30), (30, 35), (35, 40), (40, 99)]:
        k = (mt >= a) & (mt < b)
        if k.sum(): print(f'  {a}~{b}분 n={k.sum()} 정확도 {np.mean((p[k] > .5) == yt[k]) * 100:.1f}%  · 확신 80%+ 비율 {np.mean(np.abs(p[k] - .5) >= .3) * 100:.0f}% (그중 정확도 {np.mean(((p[k] > .5) == yt[k])[np.abs(p[k] - .5) >= .3]) * 100:.1f}%)')
    cal = [(np.mean(yt[(p >= q) & (p < q + .1)]), ((p >= q) & (p < q + .1)).sum()) for q in np.arange(0, 1, .1)]
    print('  보정:', ' · '.join(f'{int(q*100)}~{int(q*100)+10}%→{c*100:.0f}%' for q, (c, n) in zip(np.arange(0, 1, .1), cal) if n))
    imp = sorted(zip(m.feature_importance('gain'), cols), reverse=True)[:15]
    print('  중요 특성:', ', '.join(f'{c}' for g, c in imp))
    json.dump({'best': m.best_iteration}, open('.cache/wp-best.json', 'w'))
else:
    nb = json.load(open('.cache/wp-best.json'))['best'] if len(sys.argv) < 3 else int(sys.argv[2])
    m = lgb.train(P, lgb.Dataset(X, y), num_boost_round=int(nb * 1.1))
    json.dump({'feats': cols, 'dump': m.dump_model()}, open('.cache/wp-trees.json', 'w'))
    print('저장: 트리', m.num_trees())
