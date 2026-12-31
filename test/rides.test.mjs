// 站和站之间的小游戏：隔一站一局，打乱了轮着来，玩过几次就快几级
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, newBag, nextRide } from '../site/js/rides.js';
import { shuffle } from '../site/js/levels.js';

test('隔一站出一局；六种各出一次才重来，换一圈时不接着出同一种；第几轮照这一种玩过几次算', () => {
  for (let rep = 0; rep < 200; rep++) {
    const rd = JSON.parse(JSON.stringify(newBag(1))), all = Array.from({ length: 48 }, () => nextRide(rd, shuffle)), got = all.filter(Boolean);
    all.forEach((x, i) => assert.equal(!!x, i % 2 === 0, `第 ${i + 1} 站`));
    got.forEach((x, i) => { assert.equal(x.lvl, 1 + Math.floor(i / 6)); if (i) assert.notEqual(x.kind, got[i - 1].kind); });
    for (let c = 0; c < 4; c++) assert.deepEqual(got.slice(c * 6, c * 6 + 6).map((x) => x.kind).sort(), [...ORDER].sort());
  }
});

test('以前的存档接着原来的快慢：玩过 20 站，六种都从第 4 轮起；从二年级下册开始的新孩子从第 1 轮起', () => {
  assert.equal(nextRide(newBag(20), shuffle).lvl, 4); assert.equal(nextRide(newBag(1), shuffle).lvl, 1);
});
