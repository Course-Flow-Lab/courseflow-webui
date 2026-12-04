import test from 'node:test';
import assert from 'node:assert/strict';
import { createCaptchaPointerQueue } from '../src/captcha-input.js';

test('验证码输入队列合并积压的移动事件并保留按下、松开顺序', async () => {
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  const sent = [];
  const queue = createCaptchaPointerQueue(async action => {
    sent.push(action);
    if (action.type === 'press') {
      entered.resolve();
      await release.promise;
    }
  });

  queue.push({ type: 'press', x: 1, y: 2 });
  await entered.promise;
  for (let x = 10; x < 100; x += 1) queue.push({ type: 'move', x, y: 2 });
  queue.push({ type: 'release', x: 100, y: 2 });
  release.resolve();
  await queue.idle();

  assert.deepEqual(sent, [
    { type: 'press', x: 1, y: 2 },
    { type: 'move', x: 99, y: 2 },
    { type: 'release', x: 100, y: 2 },
  ]);
});

test('重置验证码输入时丢弃尚未发送的旧位置', async () => {
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  const sent = [];
  const queue = createCaptchaPointerQueue(async action => {
    sent.push(action);
    if (action.type === 'press') {
      entered.resolve();
      await release.promise;
    }
  });

  queue.push({ type: 'press', x: 1, y: 2 });
  await entered.promise;
  queue.push({ type: 'move', x: 10, y: 2 });
  queue.reset();
  queue.push({ type: 'move', x: 20, y: 2 });
  release.resolve();
  await queue.idle();

  assert.deepEqual(sent, [
    { type: 'press', x: 1, y: 2 },
    { type: 'move', x: 20, y: 2 },
  ]);
});
