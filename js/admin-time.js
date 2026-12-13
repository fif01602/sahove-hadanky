// 🛠️ ADMIN — posun času (len localhost). Načítava sa ako PRVÝ skript v <head>,
// ešte pred modulmi appky, aby celá appka videla „falošný“ čas.
// Posun nastavuje admin panel (js/admin.js) do localStorage 'adminTimeOffset' (ms).
(function () {
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (!local) return
  var off = parseInt(localStorage.getItem('adminTimeOffset'), 10) || 0
  if (!off) return
  var RealDate = Date
  class AdminDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + off)
      else super(...args)
    }
    static now() { return RealDate.now() + off }
  }
  window.Date = AdminDate
  window.__adminRealDate = RealDate
})()
