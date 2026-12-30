const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ios-ota-cleanup-'))
const bin = path.resolve(__dirname, '../build/iOS OTA.app/Contents/MacOS/ios-ota')
function run(args, ok = true) {
  const r = spawnSync(bin, args.split(' '), {
    env: {...process.env, IOS_OTA_STORE: root}, encoding: 'utf8'
  })
  assert.equal(r.signal, null)
  assert.equal(r.status, ok ? 0 : 1, args + ' ' + r.stderr)
  return r.stdout
}
function seed(prefix, saved, expiry = 4102444800) {
  const id = prefix.padEnd(64, '0')
  const row = {id, saved, expiry, title:'Test', bundle:'test', label:'Fixture', size:3, version:'1', build:'2'}
  fs.writeFileSync(path.join(root, id+'.ipa'), 'ipa')
  fs.writeFileSync(path.join(root, id+'.json'), JSON.stringify(row))
  return id
}
function check(...ids) {
  for (const ext of ['.ipa', '.json']) {
    assert.deepEqual(fs.readdirSync(root).filter(f => f.endsWith(ext) && f !== 'other.json').sort(),
      ids.map(id => id+ext).sort())
  }
}
try {
  fs.writeFileSync(path.join(root,'key'), 'untouched')
  fs.writeFileSync(path.join(root,'other.json'), '{}')
  const a = seed('aaaaaaaa1',1)
  const b = seed('aaaaaaaa2',2,1)
  const c = seed('cccccccc',3)
  const d = seed('dddddddd',4)
  assert.match(run('list'), /4 saved .*Keep 10/)
  assert.match(run('--list'), /Expired/)
  for (const cmd of ['delete aaaaaaaa','delete ../other','delete ffffffff','clear','prune --keep 0','retention 101','prune --expired extra']) run(cmd,false)
  check(a,b,c,d)
  run('prune --expired')
  check(a,c,d)
  run('delete cccccccc')
  check(a,d)
  run('prune --keep 1')
  check(d)
  assert.match(run('list'), /Keep 10/)
  seed('bbbbbbbb',5)
  run('retention 1')
  check('bbbbbbbb'.padEnd(64,'0'))
  run('clear --yes')
  check()
  assert.match(run('list'), /0 saved .*Keep 1/)
  assert.equal(fs.readFileSync(path.join(root,'key'),'utf8'),'untouched')
  assert.equal(fs.readFileSync(path.join(root,'other.json'),'utf8'),'{}')
  console.log('Isolated library cleanup checks passed.')
} finally {
  fs.rmSync(root,{recursive:true,force:true})
}
