import assert from 'node:assert/strict';
import {test} from 'node:test';
import {startTestServer} from './support/app-server.js';

function scenario(name, run) {
  test(name, async (t) => {
    const app = await startTestServer();
    t.after(() => app.stop());

    async function create(title, extra = {}) {
      const res = await app.book({title, ...extra});
      assert.equal(res.status, 201);
      const row = (await app.listBookings()).find((b) => b.title === title);
      if (extra.wait) {
        assert.equal(row.status, 'waiting');
        assert.equal(row.id, res.body.id);
      } else {
        assert.equal(row.status, 'booked');
      }
      return row.id;
    }

    const cancel = async (id) => {
      const res = await app.api(`/api/bookings/${id}/cancel`, 'PATCH', {scope: 'single'});
      assert.equal(res.status, 200);
    };

    const states = async () =>
      (await app.listBookings())
        .filter((b) => b.date.startsWith('2099'))
        .sort((a, b) => a.id - b.id)
        .map((b) => b.status);

    await run({app, create, cancel, states});
  });
}

// Lô 1 — AC1, AC3
scenario('AC1: chỉ chờ lịch đơn bị trùng khi chọn rõ', async ({app, create}) => {
  assert.equal((await app.book({wait: true})).status, 409); // phòng trống thì không xếp hàng
  await create('A');
  assert.equal((await app.book()).status, 409);
  assert.equal((await app.book({repeatWeekly: true, weeks: 2, wait: true})).status, 400);
  await create('B', {wait: true});
});

scenario('AC3: rời hàng chờ vẫn giữ dòng lịch sử', async ({app, create, cancel, states}) => {
  await create('A');
  await cancel(await create('B', {wait: true}));
  assert.deepEqual(await states(), ['booked', 'cancelled']);
  // người chờ rời hàng không kéo người khác lên
  assert.equal((await app.book({title: 'B2', wait: true})).status, 201);
  assert.deepEqual(await states(), ['booked', 'cancelled', 'waiting']);
});
