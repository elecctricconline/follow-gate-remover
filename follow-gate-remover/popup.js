const $ = id => document.getElementById(id)

function show(state, title, text) {
  document.body.dataset.state = state
  $('title').textContent = title
  $('status').textContent = text
}

function describe(page, enabled) {
  if (page.removed) show('removed', 'Gate removed', `You can use ${page.host} without following anyone.`)
  else if (page.stuck) show('stuck', 'Nothing behind this gate', `${page.host} hasn't loaded the content, so there is nothing to show.`)
  else if (!enabled) show('off', 'Off for this site', `Gates on ${page.host} are left in place.`)
  else show('clear', 'No gate here', `Nothing on ${page.host} is asking for a follow.`)
}

async function main() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const ask = type => chrome.tabs.sendMessage(tab.id, { type }, { frameId: 0 })

  let page
  try {
    page = await ask('status')
  } catch {
    show('blocked', "Can't run on this page", 'If you just installed or updated the extension, refresh the tab.')
    return
  }

  const { disabledHosts } = await chrome.storage.local.get({ disabledHosts: [] })
  const enabled = !disabledHosts.includes(page.host)
  $('enabled').checked = enabled
  $('controls').hidden = false
  describe(page, enabled)

  $('enabled').onchange = async () => {
    const hosts = new Set(disabledHosts)
    if ($('enabled').checked) hosts.delete(page.host)
    else hosts.add(page.host)
    await chrome.storage.local.set({ disabledHosts: [...hosts] })
    await chrome.tabs.reload(tab.id)
    window.close()
  }

  $('force').onclick = async () => {
    const after = await ask('force')
    if (after.removed > page.removed) show('removed', 'Popup removed', 'Refresh the page to bring it back.')
    else show('clear', 'Nothing to remove', 'Logins, payments and captchas are always left alone.')
    page = after
  }
}

main()
