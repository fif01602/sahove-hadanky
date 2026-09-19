// Malý vyskakovací popup pre odomknutý achievement/quest — používajú ho
// achievements.js aj quests.js, preto je vlastný modul.

let popupTimeout = null

export function showAchievementPopup(achievement) {
  const popup = document.getElementById('achievementPopup')
  document.getElementById('popupIcon').textContent = achievement.label.split(' ')[0]
  document.getElementById('popupName').textContent = achievement.label
  document.getElementById('popupDesc').textContent = achievement.desc
  clearTimeout(popupTimeout)
  popup.classList.add('show')
  popupTimeout = setTimeout(() => {
    popup.classList.remove('show')
  }, 3500)
}
