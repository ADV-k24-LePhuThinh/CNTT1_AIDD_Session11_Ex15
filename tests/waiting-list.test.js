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
      const res = await app.api(`/api/bookings/${id}/cancel`, 'PATCH', {scope: 'following'});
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

// Lô 2 — AC2, AC4
scenario('AC2: hủy lịch tự chuyển lượt chờ theo thứ tự đăng ký', async ({app, create, cancel, states}) => {
  const a = await create('A');
  assert.equal((await app.book({date: '2099-03-02', title: 'X'})).status, 409);
  const b = await create('B', {wait: true});
  const c = await create('C', {wait: true, owner: 'Hà'});
  await create('D', {wait: true});
  await cancel(b); // rời hàng: dòng cancelled, không kéo ai
  await cancel(a); // A hủy → C được đặt, D vẫn chờ
  assert.deepEqual(await states(), ['cancelled', 'cancelled', 'booked', 'waiting']);
  await cancel(c); // C hủy → D được đặt
  assert.deepEqual(await states(), ['cancelled', 'cancelled', 'cancelled', 'booked']);
});

scenario('AC2: trùng một phần vẫn chờ, người sau đủ chỗ được đặt, chạm đầu giờ thì hợp lệ', async ({create, cancel, states}) => {
  const a = await create('A');
  await create('B', {startTime: '10:00', endTime: '11:00'});
  await create('C', {wait: true, startTime: '09:30', endTime: '10:30'});
  await create('D', {wait: true});
  await cancel(a);
  assert.deepEqual(await states(), ['cancelled', 'booked', 'waiting', 'booked']);
});

scenario('AC4: hủy cả chuỗi thì xét từng ngày, phòng khác không ảnh hưởng', async ({create, cancel, states}) => {
  const a = await create('A', {repeatWeekly: true, weeks: 2}); // 2099-03-02, 2099-03-09
  await create('B', {roomId: 2});
  await create('C', {wait: true});
  await create('D', {wait: true, date: '2099-03-09'});
  await cancel(a);
  assert.deepEqual(await states(), ['cancelled', 'cancelled', 'booked', 'booked', 'booked']);
});
