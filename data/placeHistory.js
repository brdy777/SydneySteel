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
  record('Blast furnaces',1900,'First furnace lighting','The first of four original blast furnaces was lit under A. J. Moxham. The account does not identify its position within the furnace group.','p. 20','Environmental Protection Service · EPS1980.pdf')
  record('works',1901,'Furnace construction','CBCL records the first steel tap while construction continued on blast furnaces and ten open hearth furnaces. The date of the first tap does not establish completion of the whole works.','p. 47',cbcl)
  record('works',1905,'Sydney Cement Company','CBCL places the new cement plant on the eastern shore of Muggah Creek. The steelworks label gives the industrial area only.','p. 47',cbcl)
  // Commercial and Financial Chronicle, Railway and Industrial Section.
  // FRASER, Federal Reserve Bank of St. Louis, Dominion Iron & Steel entries.
  // https://fraser.stlouisfed.org/files/docs/publications/cfc/cfc_19060428_supplement.pdf#page=163
  // https://fraser.stlouisfed.org/files/docs/publications/cfc/cfc_19080425_supplement.pdf#page=149
  const april06='Commercial & Financial Chronicle · 28 April 1906 · p. 161'
  const april08='Commercial & Financial Chronicle · 25 April 1908 · p. 153'
  record('ovens',1904,'Coke oven count','The 1906 company profile reports 450 ovens complete by January 1904. It treats the larger expansion target as future work. These are site totals.','p. 163',april06)
  record('works',1905,'Rail mill operation','The company profile dates rail mill operation to June 1905. CBCL’s earlier 1904 entry concerns construction.','p. 163',april06)
  record('works',1906,'Open Hearth','The April profile reports five of ten furnaces operating. This is an operating count for that report, separate from the number installed.','p. 163',april06)
  record('works',1906,'Rail mill capacity','Reported capacity was 400 tons per day. Actual daily output is unknown.','p. 163',april06)
  record('Blast furnaces',1906,'Four blast furnaces','The company profile lists four blast furnaces. It does not specify how many were lit.','p. 163',april06)
  record('Blooming mill',1906,'Blooming mill','The April inventory lists a blooming mill alongside billet and rod mills. The outline is still the approximate 1900 reference.','p. 163',april06)
  record('ovens',1907,'Coke oven count','The April 1908 company profile reports 500 ovens completed by January 1907. The report does not allocate them to individual banks.','p. 149',april08)
  record('works',1908,'Rail mill capacity','The April profile gives a capacity of 700 tons per day, up from 400 in the 1906 profile. The reports do not date the change.','p. 149',april08)
  record('works',1908,'Steelmaking capacity','Reported plant capacity was 1,000 tons of steel per day. The inventory includes open hearth, billet, blooming and rod facilities.','p. 149',april08)
  record('Blast furnaces',1908,'Four blast furnaces','Four blast furnaces are again listed in the April profile. This inventory predates the 1909 construction record.','p. 149',april08)
  record('Blooming mill',1908,'Blooming mill','The April inventory again includes the blooming mill. It does not establish whether the building changed.','p. 149',april08)
  // Beaton quotes and synthesizes earlier directories. Those references
  // are secondary evidence, never direct readings of the 1903/1914 editions.
  record('Henry St',1903,'William Bolden','Beaton cites the 1903 Sydney directory for rented housing on Henry Street. The lot and owner are unknown.','p. 132')
  record('Tupper St',1903,'Isaiah Robinson','Beaton places this steelworker in rented housing on Tupper in her discussion of the 1903 directory. The house number is unknown.','p. 132')
  record('Lingan Road',1903,'37 Lingan Road','Beaton’s account of the 1903 directory puts furnace worker Louis Fletcher here as a boarder.','p. 132')
  record('works',1903,'General Office','Beaton dates the stone and brick office on Sydney Harbour in front of the plant to 1903. The alleged earlier use of a Bay Street house remains unverified.','p. 132, note 51')
  record('pier',1904,'Ferris Street fire','A May 1904 newspaper report cited by Beaton describes a fire in a double house occupied by the MacDonald and Corbet families. The lot remains unknown.','p. 142, note 66')
  record('pier',1907,'Bonnie View boarding house','Beaton compares the 1903 and 1907 directories. The former hotel was described as a boarding house by 1907, uphill from the coal wash plant and blast furnaces.','pp. 159–160')
  record('pier',1912,'MacQuarrie’s Crossing','Beaton reports that an underpass replaced the grade crossing on Victoria Road in 1912. The track alignment still needs verification.','pp. 63–64')
  record('Laurier St',1913,'Laurier block survey','A social survey counted four double houses, a three-family house and a five-family house among other dwellings. It also reported three vacancies. Exact block limits are unknown.','pp. 111–112')
  record('pier',1913,'Victoria Road paving','The Daily Post announced paving from the railway underpass to Dominion Street. The announcement does not confirm the completion date.','p. 64')
  record('pier',1914,'Victoria Road hotels','Beaton’s comparison cites several directories including 1914. She places the Globe, Castle, Quirk’s and Brunswick House around 1907–14. Individual 1914 listings and closing dates remain unverified.','pp. 161–162, note 105')
  record('Tupper St',1914,'Martinello hotel evidence','Beaton describes a Tupper Street hotel that survived through the First World War. The account gives no opening date or confirmed 1914 address. The 1907–08 grocery and Tremont listings remain distinct.','pp. 161–162')
  // https://www.archivesvirtuelles-cnd.org/en/school-album/holy-redeemer-convent
  entries.push({place:'pier',year:1902,subject:'Holy Redeemer Convent',
    text:'The congregation dates the institution to 1902 and lists 1135 Victoria Road before a location near 77 James. The date of the move is unknown.',
    source:'Congrégation de Notre-Dame Archives · Holy Redeemer Convent, Sydney'})
  // Survey blueprints preserved locally in assets/archive/ns/.
  const bp1904='NS Archives · map 1289 (1904) · assets/archive/ns/ns-1289-1.jpg'
  entries.push({place:'pier-site-fire',year:1904,subject:'Ward 5 fire station (1904 blueprint)',
    text:'Survey blueprint of Victoria Road, St Alban’s Avenue, Columbus Avenue and James Street marks the Fire Station on the west side of Victoria Road between James and Columbus.',
    source:bp1904})
  entries.push({place:'pier-road-St Albans Ave',year:1904,subject:'St Alban’s Avenue survey',
    text:'Measured 1,791 ft 6 in east from Victoria Road to the eastern fence line on the 1904 blueprint.',
    source:bp1904})
  entries.push({place:'pier-road-Columbus Ave',year:1904,subject:'Columbus Avenue survey',
    text:'Surveyed east from Victoria Road between St Alban’s Avenue and James Street, with Acton House and Rockett House marked near Lingan Road.',
    source:bp1904})
  entries.push({place:'pier-road-James St',year:1904,subject:'James Street survey',
    text:'Measured 2,315 ft east from Victoria Road to Lingan Road on the 1904 blueprint.',
    source:bp1904})
  entries.push({place:'Grand Lake Road',year:1900,subject:'Burns property subdivision',
    text:'H. P. Morrison’s November 1900 plan lays out lots along Grand Lake Road, Cornishtown Road, Cabot, Willow, Spruce, Vulcan, Beech, Birch, Ash, Elm and Forrest streets. Individual construction dates require separate evidence.',
    source:'NS Archives · map 1266 (1900) · assets/archive/ns/ns-1266-1.jpg'})
  return entries
})()
