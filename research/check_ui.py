"""Developer smoke test. Uses a temporary database, never the owner's decisions."""
import json
from pathlib import Path
import shutil
import sys
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect
from serve import server

def check(page, url):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if not r.url.startswith(url+'/') else None)
    page.set_default_timeout(7000)
    assert page.request.get(url+'/research/pilots.json').status==404
    assert page.request.post(url+'/save',data={}).status==403
    page.goto(url)
    def until(expr):
        for _ in range(100):
            if page.evaluate(expr): return
            page.wait_for_timeout(50)
        raise AssertionError((expr,errors))
    def click(selector):
        page.locator(selector).click()
    def capture(name):
        if len(sys.argv)>1:
            page.screenshot(path=str(Path(sys.argv[1]) / (name+'.png')))
    expect(page.locator('#title')).to_contain_text('Victoria Park')
    until('primary.img && primary.img.width === 5848')
    capture('desk')
    click('[data-page="objects"]')
    expect(page.locator('#hereObjects .entry')).to_have_count(3)
    capture('objects')
    page.select_option('#objectId','sydney-foundry-waterfront')
    expect(page.locator('#objectHistory')).to_contain_text('Esplanade')
    page.select_option('#objectId','sydney-steelworks-skyline')
    expect(page.locator('#objectHistory .entry')).to_have_count(2)
    capture('skyline')
    click('#objectHistory button:text("Open mark 1")')
    expect(page.locator('#title')).to_contain_text('HMCS Protector')
    page.select_option('#objectId','')
    page.fill('#objectName','Temporary comparison')
    page.fill('#objectNote','A test, no historical claim')
    click('#objectAdd')
    oid=page.input_value('#objectId')
    assert oid
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    page.reload()
    click('[data-page="objects"]')
    page.select_option('#objectId',oid)
    page.select_option('#objectMark','trees')
    page.select_option('#objectConfidence','Rejected')
    page.fill('#objectNote','Different foreground')
    click('#objectAdd')
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    page.reload()
    click('[data-page="objects"]')
    page.select_option('#objectId',oid)
    expect(page.locator('#objectHistory .entry')).to_have_count(2)
    expect(page.locator('#objectHistory')).to_contain_text('Rejected')
    click('#objectHistory button:text("Unlink")')
    expect(page.locator('#objectHistory .entry')).to_have_count(1)
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    print('Shared identity, navigation, rejection, reload and unlink passed.')
    for button,pane in [('#leftToggle','#library'),('#rightToggle','#inspector')]:
        click(button)
        expect(page.locator(pane)).to_be_hidden()
        click(button)
        expect(page.locator(pane)).to_be_visible()
    assert page.locator('#list .card').count() >= 36
    page.select_option('#district','Whitney Pier')
    click('[data-id="bi-91-580-22550"]')
    click('[data-page="links"]')
    until('secondary.img !== null')
    capture('compare')
    page.evaluate('selectMark(secondary,0)')
    page.fill('#markLabel','Reference edit')
    click('#doneMark')
    page.fill('#find','museum-3')
    page.select_option('#from','porch')
    page.select_option('#to','arch')
    page.fill('#why','Testing the connection')
    click('#join')
    click('#closeCompare')
    page.on('dialog',lambda dialog: dialog.accept('Test point') if dialog.type=='prompt' else dialog.accept())
    click('[data-tool=point]')
    click('#photo')
    expect(page.locator('#marks input')).to_have_count(5)
    click('[data-page="review"]')
    page.select_option('#status','Unusable')
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    page.reload()
    until("db && db.rows['bi-91-593-22554'].marks[0][2] === 'Reference edit'")
    page.select_option('#filter','Unusable')
    click('[data-id="bi-91-580-22550"]')
    expect(page.locator('#marks input')).to_have_count(5)
    click('#log summary')
    page.get_by_text('Load revision 0').click()
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    expect(page.locator('#marks input')).to_have_count(4)
    click('[data-page="locate"]')
    until('streets.length > 100')
    if page.evaluate('db.properties'):
        page.locator('#matches button').first.wait_for()
        click('#residential')
        page.locator('#matches button').first.click()
        assert page.evaluate('selected.outlines.length') == 1
        assert page.evaluate('filtered.length') > 0
    click('#mapSize')
    expect(page.locator('#mapSize')).to_have_text('Smaller map')
    click('#mapSize')
    click('[data-mode="camera"]')
    click('#map')
    expect(page.locator('#position')).to_contain_text('camera')
    capture('map')
    click('[data-page="tasks"]')
    expect(page.locator('#directory')).to_contain_text('Royal Oak')
    page.select_option('#site','gate-1 / gatehouse A')
    expect(page.locator('#timeline .entry')).to_have_count(2)
    page.fill('#building','Test site')
    page.fill('#basis','Clear view')
    click('#record')
    expect(page.locator('#timeline')).to_contain_text('Clear view')
    click('#save')
    expect(page.locator('#message')).to_contain_text('Saved')
    click('#questions')
    with page.expect_download() as d:
        click('#csv')
    assert 'Victoria Road' in d.value.path().read_text()
    with page.expect_download() as d:
        click('#backup')
    review = json.loads(d.value.path().read_text())['rows']['bi-91-580-22550']
    assert review['camera'] and review['evidence'][0][0]=='Test site'
    assert not errors,errors
    print('Offline UI, comparison, mark, save, restore, map, directory, evidence and exports passed.')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as folder, server(Path(folder)) as app, sync_playwright() as p:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        edge = Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
        browser=p.chromium.launch(executable_path=str(edge) if edge.exists() else shutil.which('chromium'))
        try:
            check(browser.new_page(viewport=dict(width=1440,height=920)), 'http://'+app.host)
        finally:
            browser.close()
            app.shutdown()
