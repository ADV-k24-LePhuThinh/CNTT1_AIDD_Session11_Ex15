"""Chay sau npm run build, can Python Playwright + Chrome. Chay: python ui_check.py"""
import os
import socket
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def exercise(page, url):
    page.set_default_timeout(3000)
    page.goto(url)

    def click(text):
        page.get_by_role('button', name=text, exact=True).click()

    def submit(title):
        page.get_by_placeholder('Nhập nội dung cuộc họp').fill(title)
        page.locator('button[type=submit]').click()

    def shot(name):
        page.screenshot(path='evidence/' + name + '.png', full_page=True)

    def card(title):
        return page.locator('article').filter(has_text=title)

    submit('Họp ban tổ chức')
    expect(page.get_by_text('Đã đặt phòng', exact=True)).to_be_visible()
    for name in ['Duyệt chương trình', 'Chuẩn bị sân khấu']:
        submit(name)
        click('Vào danh sách chờ')
        expect(page.get_by_text('Đã vào hàng chờ', exact=False)).to_be_visible()
    page.reload()
    click('Lịch của tôi')
    first = card('Duyệt chương trình')
    second = card('Chuẩn bị sân khấu')
    expect(first).to_contain_text('Đang chờ')
    expect(second).to_contain_text('Đang chờ')
    shot('ui-01-queue')
    card('Họp ban tổ chức').get_by_text('Hủy lịch').click()
    click('Quay lại')
    expect(first).to_contain_text('Đang chờ')
    card('Họp ban tổ chức').get_by_text('Hủy lịch').click()
    click('Xác nhận hủy')
    expect(first).to_contain_text('Đã đặt')
    expect(second).to_contain_text('Đang chờ')
    shot('ui-02-promotion')
    second.get_by_text('Rời hàng chờ').click()
    click('Xác nhận rời')
    expect(second).to_contain_text('Đã hủy')
    page.reload()
    click('Lịch của tôi')
    expect(first).to_contain_text('Đã đặt')
    expect(second).to_contain_text('Đã hủy')
    page.set_viewport_size({'width': 390, 'height': 844})
    shot('ui-03-withdraw-mobile')
    print('PASS: join, reload, back, cancel, promote, withdraw, reload')


with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = str(sock.getsockname()[1])
    proc = subprocess.Popen(
        ['node', 'server/index.js'],
        env=dict(os.environ, PORT=port, DB_PATH=str(Path(temp) / 'ui.db')),
    )
    try:
        with pw.chromium.launch(channel='chrome') as browser:
            exercise(browser.new_page(), 'http://127.0.0.1:' + port)
    finally:
        proc.terminate()
        proc.wait()
