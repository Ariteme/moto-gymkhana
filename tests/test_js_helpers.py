"""Unit tests for plain JS helpers, run through Node. No network needed."""
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).parent.parent

WP_ROUNDS = """<ul><li class='card'><a href='/rounds/46'><strong>#WP3</strong></a> — <span>ouverte</span></li>
<li class='card'><a href='/rounds/45'><strong>#WP2</strong></a> — <span>clôturée</span></li>
<li class='card'><a href='/rounds/19'><strong>GP8 permanent</strong></a> — <span>ouverte</span></li></ul>"""

WP_ROW = ("<tr><td>{}</td><td>{}</td><td>{}</td><td>0:34.432</td><td>0</td><td><strong>0:34.432</strong></td>"
          "<td>118.09%</td><td>XSR700</td><td><a target=\"_blank\" href=\"{}\">Vidéo</a></td></tr>")
WP_ROUND = ("<span data-deadline='2026-12-31 23:59'></span><table><tr><th>#</th></tr>"
            + WP_ROW.format(1, 'Reno  Deb', 'FRANCE', 'https://youtu.be/a')
            + WP_ROW.format(10, 'Anton &amp; Co', 'ISRAEL', 'https://youtu.be/b?si=1')
            + WP_ROW.format(11, 'Bad link', 'israël', 'javascript:alert(1)') + "</table>")


def run_js(module, expression, arg):
    script = (f"import * as m from {json.dumps((ROOT / 'lib' / module).as_uri())};"
              f"const arg = {json.dumps(arg)};"
              f"console.log(JSON.stringify({expression}))")
    out = subprocess.run(['node', '--input-type=module', '-e', script],
                         capture_output=True, text=True, timeout=20)
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


def test_wp_rounds():
    rounds = run_js('westpistards.mjs', 'm.parseRounds(arg)', WP_ROUNDS)
    assert [(r['id'], r['name'], r['isOpen'], r['isPermanent']) for r in rounds] == [
        (46, '#WP3', True, False), (45, '#WP2', False, False), (19, 'GP8 permanent', True, True)]


def test_wp_round_keeps_only_israelis():
    r = run_js('westpistards.mjs', 'm.parseRound(arg)', WP_ROUND)
    assert (r['deadline'], r['totalRiders'], r['leaderTimeStr']) == ('2026-12-31 23:59', 3, '0:34.432')
    assert [x['rank'] for x in r['ilRiders']] == [10, 11]
    assert r['ilRiders'][0] == {'rank': 10, 'name': 'Anton & Co', 'finalTimeStr': '0:34.432', 'pct': 118.09,
                                'bike': 'XSR700', 'youtubeUrl': 'https://youtu.be/b?si=1'}
    assert r['ilRiders'][1]['youtubeUrl'] is None


def test_wp_round_title():
    names = ['#2026west pistardsWP3', 'WP5 2026', 'GP8 permanent']
    assert run_js('westpistards.mjs', 'arg.map(m.roundTitle)', names) == ['WP3 · 2026', 'WP5 · 2026', 'GP8 permanent']


def test_wp_rated_by_world_record():
    round_ = {'ilRiders': [{'finalTimeStr': '0:30.964', 'pct': 114.73}, {'finalTimeStr': None, 'pct': None}]}
    r = run_js('westpistards.mjs', 'm.rateByRecord(arg, { worldRecord: 24.71, worldRecordStr: "00:24.71" })', round_)
    assert ([x['pct'] for x in r['ilRiders']], r['worldRecordStr']) == ([125.31, None], '00:24.71')


def test_wp_nationality_spellings():
    values = ['IL', 'isr', 'ISRAEL', 'Israël', 'ISRAÉLIENNE', 'Israeli', 'FR', 'BRAZIL', 'Islande', '']
    assert run_js('westpistards.mjs', 'arg.map(m.isIsraeli)', values) == [True] * 6 + [False] * 4


def test_lap_time():
    cases = {'68.43': 68.43, '68,43': 68.43, '0:34.432': 34.432, '1:08.4': 68.4, '10': 10, '600': 600,
             '9.99': None, '600.1': None, '23333': None, '1:75': None, '': None, 'abc': None, '-20': None}
    assert run_js('lapTime.mjs', 'arg.map(m.parseLapTime)', list(cases)) == list(cases.values())
