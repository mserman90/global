const { RadioBrowserApi } = require('radio-browser-api')
const api = new RadioBrowserApi('SigintApp')
api.searchStations({
  limit: 1
}).then(data => console.log(data.map(d => d.name))).catch(console.error)
