'use strict'

// Page numbers count PDF pages, including front matter. Geometry bindings are
// specific to a reference. A subject can recur without inheriting a footprint.
window.placeHistory = (() => {
  const beaton = 'E. C. Beaton, 1996 · history.pdf'
  const cbcl = 'CBCL, 1999 · CBCL1999.pdf'
  const entries = []
  function record(place, year, subject, text, pages, source=beaton) {
    entries.push({place,year,subject,text,source:source+' · PDF '+pages})
  }
  record('pier',1900,'Whitney Pier','The Daily Record described rapid settlement and rising lot prices in September. The account gives no boundary for the built-up area.','p. 61')
  record('pier',1901,'Eastmount School','Beaton dates the school to 1901. Its lot still needs confirmation.','p. 63')
  record('pier',1902,'School for Black families','A school opened for the children of African American steelworkers. Its address is unresolved.','p. 63')
  record('pier',1903,'Bay Street','Beaton identifies the Bay Street district in McAlpine’s directory. The neighbourhood included Brow and Henry streets.','p. 59')
  record('pier',1904,'Electric tram','Service ran from near the Dominion Street ferry pier to MacQuarrie’s Crossing on Victoria Road. The route between the endpoints remains approximate.','pp. 63–64')
  record('pier',1904,'Public services','At incorporation the district had two additional schools, fire halls on Jamieson Street and at the coke ovens, and hydrants along Victoria Road.','p. 63')
  record('pier',1905,'Victoria Road shops','Businesses occupied nearly the entire east side of Victoria Road by this year. Lower Lingan Road also had a commercial centre.','p. 61')
  record('pier',1907,'Fitzgerald house','Frank Fitzgerald had a house built facing Victoria Road near the steelworks. The district marker gives only the neighbourhood.','p. 201')
  record('cokeville',1901,'Cokeville','Also called Cokeovia. Hankard, Laurier and Tupper were named streets among many unnamed lanes near the ovens.','p. 59')
  for (const street of ['Hankard St','Laurier St','Tupper St']) {
    record(street,1901,'Cokeville',street+' is one of three streets named in the account of Cokeville. The street path comes from the 1900 plan.','p. 59')
  }
  record('Whitney Ave',1901,'Company housing','DISCO built 28 detached, two-and-a-half-storey houses for senior managers on Whitney Avenue. Individual lots are unresolved.','p. 128')
  record('Railroad St',1907,'Shackville','Beaton describes about twenty buildings on the 1907 Goad plan. Oral history places bunkhouses across the railway near Gate 5. The street marks the vicinity only.','p. 147')
  record('works',1901,'Open Hearth','Beaton reports steel production in December with ten 50-ton open hearth furnaces. The department’s exact building remains unlocated.','p. 52')
  record('works',1901,'Muggah Creek','Slag production began in 1901. Early dumping altered the estuary, but the account gives no dated shoreline.','p. 67',cbcl)
  record('works',1902,'Worker housing','Construction began on company double houses along the extension of Victoria Road on the Sydney side of the works.','p. 128')
  record('works',1903,'Heavy and structural mills','By about 1903 the works processed ingots and blooms and produced wire, rod and bar. Individual mill positions are uncertain.','p. 52')
  record('works',1904,'Rail and rod mills','The industrial chronology lists construction of rail and rod mills. This entry does not locate their walls.','p. 47, table 2-9',cbcl)
  record('works',1909,'Blast furnaces','The chronology records new blast furnaces. Their positions relative to the early furnaces remain unresolved.','p. 47, table 2-9',cbcl)
  record('works',1909,'Company housing','By 1909 the company owned roughly 142 houses and had 393 applications on file. The totals cover company housing across Sydney.','p. 128')
  record('ovens',1900,'Battery No. 1','Coking was underway by 1900. CBCL gives conflicting start years of 1899 and 1900. Its count of 400 ovens describes the battery as a whole.','pp. 47, 53',cbcl)
  record('domtar',1901,'Dominion Tar and Chemical','The site history dates tar processing to 1901–1963. The chronology gives a later start. The precise opening year is disputed.','pp. 47, 54, 65',cbcl)
  record('domtar',1903,'Tar recycling','Table 2-9 places the start of tar recycling in 1903. Products included creosote and pitch.','p. 47',cbcl)
  return entries
})()
