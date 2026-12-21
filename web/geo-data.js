/* Institution location evidence. City labels describe known campuses or institutional
   addresses, not the campus of every programme. ROR lookup extends worldwide coverage. */
(function(g){
'use strict';
const known={
23:['The Hague','https://www.thuas.com/about-thuas/contact/location-the-hague-main-campus','Den Haag'],
49:['Egham','https://www.royalholloway.ac.uk/student-life/our-campus/'],
449:['Daytona Beach','https://erau.edu/about/contact-us','Prescott'],
654:['Cambridge','https://www.mit.edu/contact/index.html'],
1180:['London','https://londonhigher.ac.uk/members/'],
1562:['Melbourne','https://www.monash.edu/about/our-locations/clayton-campus/about-clayton-campus','Clayton'],
1574:['Melbourne','https://about.unimelb.edu.au/campus-locations/parkville-campus','Parkville'],
1576:['Sydney','https://www.unsw.edu.au/study/your-future/where-is-unsw-sydney-located','Kensington'],
2230:['Edmonton','https://www.ualberta.ca/en/visitor-hub/index.html'],
2231:['Vancouver','https://www.ubc.ca/about/contact.html','Kelowna'],
3204:['Espoo','https://www.aalto.fi/en/campus/campus-maps-addresses-and-opening-hours-in-otaniemi','Otaniemi'],
3642:['Bremen','https://constructor.university/campus-map-directions'],
3684:['Berlin','https://www.srh-university.de/en/our-campuses/berlin/'],
3702:['Munich','https://www.tum.de/en/about-tum/locations/munich'],
3878:['Hong Kong','https://hkust.edu.hk/visit','Clear Water Bay'],
6352:['Enschede','https://www.utwente.nl/en/about-us/campus/contact-route/route/'],
7606:['Singapore','https://nus.edu.sg/contact'],
7922:['Zurich','https://ethz.ch/en/campus.html'],
8420:['London','https://www.brunel.ac.uk/about/finding-us','Uxbridge'],
8424:['Cambridge','https://www.cam.ac.uk/about-the-university/visiting-the-university'],
8440:['Edinburgh','https://human-resources.ed.ac.uk/job/relocation/living-in-edinburgh/districts-and-university-locations'],
8450:['London','https://www.discoveruni.gov.uk/institution-details/10007146/','Greenwich'],
8453:['Hatfield','https://www.herts.ac.uk/contact-us/where-to-find-us'],
8465:['London','https://www.kcl.ac.uk/contactus'],
8471:['Loughborough','https://www.lboro.ac.uk/study/open-events/international-visitor-campus-tours/'],
8498:['Oxford','https://www.ox.ac.uk/about/visit-us/visiting-oxford'],
8501:['London','https://www.qmul.ac.uk/about/howtofindus/mileend/','Mile End'],
8539:['London','https://www.ucl.ac.uk/estates/our-campuses/ucl-bloomsbury-campus','Bloomsbury'],
20005:['Wageningen','https://www.wur.nl/en/contact-wur']
};
g.UniMatchGeoData=known;
})(typeof window!=='undefined'?window:globalThis);
