import { getTabs } from '../settingCategories'

const setting = (name, category, type = 'string') => ({ name, definition: { category, type } })

describe('settingCategories', () => {
  it('getTabs returns one tab for each category, in the order of the page', () => {
    const tabs = getTabs([
      setting('a', 'danger Zone'),
      setting('b', 'something new'),
      setting('c', 'backing image'),
      setting('d', 'general'),
      setting('e', 'general'),
      setting('f', 'general', 'deprecated'),
    ])
    expect(tabs.map(tab => [tab.key, tab.name, tab.settings.map(item => item.name)])).toEqual([
      ['general', 'General', ['d', 'e']],
      ['backing-image', 'Backing Image', ['c']],
      ['danger-zone', 'Danger Zone', ['a']],
      ['something-new', 'Something New', ['b']],
    ])
    expect(tabs.filter(tab => tab.dangerZone).map(tab => tab.key)).toEqual(['danger-zone'])
  })
})
