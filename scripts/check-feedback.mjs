import assert from 'node:assert/strict'
import { parseFragment } from 'parse5'

export function checkFeedbackForm(source) {
  const forms = [], fields = new Map()
  function visit(node, insideForm = false) {
    const attrs = Object.fromEntries((node.attrs ?? []).map(({name, value}) => [name, value]))
    if (node.tagName === 'form') {
      forms.push(attrs)
      insideForm = true
    }
    if (['input', 'select', 'textarea'].includes(node.tagName)) {
      assert.notEqual(attrs.type?.toLowerCase(), 'file', '反馈页不能上传文件')
      if (insideForm && attrs.name) {
        assert(!fields.has(attrs.name), '重复字段 ' + attrs.name)
        fields.set(attrs.name, attrs)
      }
    }
    for (const child of node.childNodes ?? []) visit(child, insideForm)
  }
  visit(parseFragment(source))
  assert.equal(forms.length, 1)
  const [form] = forms
  assert.equal(form.name, 'feedback')
  assert.equal(form.method.toUpperCase(), 'POST')
  assert.equal(form['data-netlify'], 'true')
  assert.equal(form['netlify-honeypot'], 'bot-field')
  const required = ['email', 'type', 'environment', 'version', 'description']
  assert.deepEqual([...fields.keys()].sort(), ['form-name', 'bot-field', ...required].sort())
  for (const name of required) assert('required' in fields.get(name), name)
  assert.equal(fields.get('form-name').type, 'hidden')
  assert.equal(fields.get('form-name').value, form.name)
  assert.equal(fields.get('email').type, 'email')
  assert.equal(fields.get('description').minlength, '10')
  return fields
}
