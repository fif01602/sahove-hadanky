// Malý vyskakovací popup pre odomknutý achievement/quest — používajú ho
// achievements.js aj quests.js, preto je vlastný modul.
// Popupy idú do fronty: keď sa naraz splní quest a odomkne pár achievementov,
// ukážu sa postupne a neprepíšu sa navzájom.

const SHOW_MS = 3500
const HIDE_MS = 500

const queue = []
let showing = false

export function showAchievementPopup(item) {
  queue.push(item)
  if (!showing) showNext()
}

function showNext() {
  const item = queue.shift()
  if (!item) {
    showing = false
    return
  }
  showing = true

  const popup = document.getElementById('achievementPopup')
  popup.querySelector('.popup-title').textContent = item.title || '🎉 Achievement odomknutý!'
  document.getElementById('popupIcon').textContent = item.label.split(' ')[0]
  document.getElementById('popupName').textContent = item.label
  document.getElementById('popupDesc').textContent = item.desc
  popup.classList.add('show')

  setTimeout(() => {
    popup.classList.remove('show')
    setTimeout(showNext, HIDE_MS)
  }, SHOW_MS)
}
