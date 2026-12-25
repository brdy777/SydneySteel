"""Exercise the 1942 scan with synthetic map positions in a temporary database."""
import json
from pathlib import Path
import shutil
import sys
import tempfile
import threading

from playwright.sync_api import expect, sync_playwright
from serve import server


def check(page, url):
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))
    page.set_default_timeout(7500)
    def until(expr):
        for _ in range(120):
            if page.evaluate(expr):
                return
            page.wait_for_timeout(50)
        raise AssertionError((expr,errors))
    page.goto(url)
    until('primary.img?.width===5848')
    assert not any(u.endswith(('modern.js', 'beatonAtlas.js')) for u in requests)
    click = page.click
    def tool(name):
        click('[data-geo="'+name+'"]')
    def put(x, y, selector='#geoMap'):
        box = page.locator(selector).bounding_box()
        page.mouse.click(box['x']+x*box['width'], box['y']+y*box['height'])
    def shot(name):
        if len(sys.argv)>1:
            page.screenshot(path=str(Path(sys.argv[1])/(name+'.png')))
    click('#openGeometry')
    expect(page.locator('#geoTitle')).to_contain_text('Victoria Park')
    expect(page.locator('#geoDate')).to_contain_text('1942-02-19')
    until('window.modern && window.beatonAtlas')
    page.wait_for_timeout(350)
    shot('geometry-start')
    click('#geoLayers')
    for key in ['Streets','Rail','Buildings','grid']:
        click('#geoLayerMenu input[value="'+key+'"]')
    click('#geoLayerMenu button')
    tool('camera')
    put(.30,.77)
    tool('aim')
    put(.30,.35)
    assert float(page.input_value('#geoBearing')) == 0
    for field, value in [('Fov','52'),('Height','215'),('Pitch','-18'),('Roll','3')]:
        page.fill('#geo'+field,value)
        page.press('#geo'+field,'Tab')
    tool('control')
    put(.5,.5,'#geoPhoto')
    put(.45,.36)
    page.fill('#geoName','Synthetic roof corner')
    page.press('#geoName','Tab')
    page.select_option('#geoConfidence','Approximate')
    tool('ray')
    put(.45,.36)
    tool('measure')
    put(.56,.55)
    put(.67,.55)
    expect(page.locator('#geoMetric')).to_contain_text('90.0°')
    tool('outline')
    for x,y in [(.62,.33),(.69,.30),(.72,.42),(.65,.45)]:
        put(x,y)
    click('#geoFinish')
    expect(page.locator('#geoMetric')).to_contain_text('m²')
    click('#geoUndo')
    assert page.locator('#geoItems option').count()==3
    click('#geoRedo')
    page.select_option('#geoItems','0')
    for target in ['#geoPhoto','#geoMap']:
        page.hover(target)
        page.mouse.wheel(0,-100)
        page.wait_for_timeout(120)
    put(.5,.5,'#geoPhoto')
    expect(page.locator('#geoName')).to_have_value('Synthetic roof corner')
    shot('geometry-test')
    click('#geoSave')
    expect(page.locator('#geoStatus')).to_contain_text('Saved')
    obj=page.evaluate('draft.geometry')
    assert obj['camera']['pitch']==-18 and obj['camera']['height']==215
    assert [o['kind'] for o in obj['items']]==['control','ray','measure','outline']
    assert all(abs(v-.5)<.01 for v in obj['items'][0]['photo'])
    assert page.evaluate('draft.marks.length===4 && !draft.camera && !draft.subject')
    click('#geoClose')
    with page.expect_download() as export:
        click('#backup')
    assert json.loads(export.value.path().read_bytes())['rows']['rcaf']['geometry']==obj
    page.reload()
    until('primary.img?.width===5848')
    click('#openGeometry')
    assert page.evaluate('draft.geometry')==obj
    expect(page.locator('#geoItems option')).to_have_count(4)
    page.set_viewport_size(dict(width=900,height=700))
    page.wait_for_timeout(200)
    shot('geometry-compact')
    assert page.evaluate('$("geometry").scrollWidth <= $("geometry").clientWidth+1')
    click('#geoClose')
    click('#openGeometry')
    click('#geoDelete')
    click('#geoClose')
    assert page.evaluate('dirty && draft.geometry.items.length===3')
    assert all(u.startswith(url+'/') for u in requests)
    assert not errors,errors
    print('1942 scan, lazy layers, camera, point, ray, measurements, footprint, undo, save, export and reopen passed.')


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as folder, server(Path(folder)) as app, sync_playwright() as p:
        threading.Thread(target=app.serve_forever,daemon=True).start()
        edge = Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
        browser=p.chromium.launch(executable_path=str(edge) if edge.exists() else shutil.which('chromium'))
        try:
            check(browser.new_page(viewport=dict(width=1320,height=840)), 'http://'+app.host)
        finally:
            browser.close()
            app.shutdown()
