// Lake facts come from the Minnesota DNR LakeFinder; ice-in and ice-out history from the DNR
// State Climatology Office. Retrieved 2027-01-01. Medians use records from 1950 on and are only
// included when the DNR has at least 20 entries for that lake. Do not add facts without a source.

export interface IceHistory {
  /** MM-DD */
  median: string;
  earliest: string;
  latest: string;
  records: number;
}

export interface Lake {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  county: string;
  nearestCommunity: string;
  acres: number;
  maxDepthFt: number;
  /** Share of the lake that is 15 feet deep or less; omitted for border waters. */
  shallowPercent: number | null;
  sharedWith: string | null;
  latitude: number;
  longitude: number;
  bounds: { west: number; south: number; east: number; north: number };
  iceIn: IceHistory | null;
  iceOut: IceHistory | null;
}

export const lakeDataRetrieved = '2027-01-01';

export const minnesotaLakes: Lake[] = [
  {
    "id": "48000200",
    "slug": "mille-lacs-lake",
    "name": "Mille Lacs Lake",
    "aliases": [
      "Mille Lacs"
    ],
    "county": "Mille Lacs",
    "nearestCommunity": "Garrison",
    "acres": 128250,
    "maxDepthFt": 42,
    "shallowPercent": 12,
    "sharedWith": null,
    "latitude": 46.2387,
    "longitude": -93.6436,
    "bounds": {
      "west": -93.8608,
      "south": 46.0838,
      "east": -93.4264,
      "north": 46.3937
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-24",
      "earliest": "2024-03-16",
      "latest": "2013-05-16",
      "records": 106
    }
  },
  {
    "id": "39000200",
    "slug": "lake-of-the-woods",
    "name": "Lake of the Woods",
    "aliases": [
      "LOW",
      "LOTW"
    ],
    "county": "Lake of the Woods",
    "nearestCommunity": "Long Point",
    "acres": 725583,
    "maxDepthFt": 210,
    "shallowPercent": null,
    "sharedWith": "Canada",
    "latitude": 48.9,
    "longitude": -94.75,
    "bounds": {
      "west": -95.2555,
      "south": 48.7452,
      "east": -94.0987,
      "north": 49.38
    },
    "iceIn": null,
    "iceOut": {
      "median": "05-03",
      "earliest": "2012-04-08",
      "latest": "2014-05-21",
      "records": 49
    }
  },
  {
    "id": "04003501",
    "slug": "upper-red-lake",
    "name": "Upper Red Lake",
    "aliases": [
      "Red Lake",
      "URL"
    ],
    "county": "Beltrami",
    "nearestCommunity": "Waskish",
    "acres": 119294,
    "maxDepthFt": 15,
    "shallowPercent": 40,
    "sharedWith": null,
    "latitude": 48.1334,
    "longitude": -94.7753,
    "bounds": {
      "west": -95.0876,
      "south": 48.0425,
      "east": -94.463,
      "north": 48.2244
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "11020300",
    "slug": "leech-lake",
    "name": "Leech Lake",
    "aliases": [],
    "county": "Cass",
    "nearestCommunity": "Walker",
    "acres": 103444,
    "maxDepthFt": 150,
    "shallowPercent": 56,
    "sharedWith": null,
    "latitude": 47.1757,
    "longitude": -94.4412,
    "bounds": {
      "west": -94.7185,
      "south": 47.0082,
      "east": -94.1639,
      "north": 47.3433
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-27",
      "earliest": "2012-04-02",
      "latest": "1950-05-23",
      "records": 223
    }
  },
  {
    "id": "11014700",
    "slug": "lake-winnibigoshish",
    "name": "Lake Winnibigoshish",
    "aliases": [
      "Winnie",
      "Lake Winnie"
    ],
    "county": "Cass",
    "nearestCommunity": "Bena",
    "acres": 56471,
    "maxDepthFt": 70,
    "shallowPercent": 37,
    "sharedWith": null,
    "latitude": 47.4501,
    "longitude": -94.1868,
    "bounds": {
      "west": -94.3577,
      "south": 47.3291,
      "east": -94.0158,
      "north": 47.5711
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-27",
      "earliest": "2012-03-30",
      "latest": "2013-05-17",
      "records": 31
    }
  },
  {
    "id": "04003000",
    "slug": "cass-lake",
    "name": "Cass Lake",
    "aliases": [],
    "county": "Beltrami",
    "nearestCommunity": "Cass Lake",
    "acres": 15958,
    "maxDepthFt": 120,
    "shallowPercent": 43,
    "sharedWith": null,
    "latitude": 47.4237,
    "longitude": -94.5623,
    "bounds": {
      "west": -94.6578,
      "south": 47.3682,
      "east": -94.4668,
      "north": 47.4792
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "27013300",
    "slug": "lake-minnetonka",
    "name": "Lake Minnetonka",
    "aliases": [
      "Tonka"
    ],
    "county": "Hennepin",
    "nearestCommunity": "Mound",
    "acres": 14206,
    "maxDepthFt": 113,
    "shallowPercent": 42,
    "sharedWith": null,
    "latitude": 44.9292,
    "longitude": -93.5947,
    "bounds": {
      "west": -93.7263,
      "south": 44.8745,
      "east": -93.4631,
      "north": 44.984
    },
    "iceIn": {
      "median": "12-08",
      "earliest": "1996-11-25",
      "latest": "2024-01-13",
      "records": 54
    },
    "iceOut": {
      "median": "04-12",
      "earliest": "1878-03-11",
      "latest": "2018-05-05",
      "records": 269
    }
  },
  {
    "id": "82016700",
    "slug": "white-bear-lake",
    "name": "White Bear Lake",
    "aliases": [
      "WBL"
    ],
    "county": "Washington",
    "nearestCommunity": "White Bear Lake",
    "acres": 2428,
    "maxDepthFt": 83,
    "shallowPercent": 55,
    "sharedWith": null,
    "latitude": 45.0765,
    "longitude": -92.9886,
    "bounds": {
      "west": -93.022,
      "south": 45.051,
      "east": -92.9552,
      "north": 45.102
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-12",
      "earliest": "2024-03-08",
      "latest": "2018-05-04",
      "records": 172
    }
  },
  {
    "id": "69037800",
    "slug": "lake-vermilion",
    "name": "Lake Vermilion",
    "aliases": [],
    "county": "St. Louis",
    "nearestCommunity": "Tower",
    "acres": 39272,
    "maxDepthFt": 76,
    "shallowPercent": 38,
    "sharedWith": null,
    "latitude": 47.8814,
    "longitude": -92.4189,
    "bounds": {
      "west": -92.7241,
      "south": 47.7787,
      "east": -92.1138,
      "north": 47.984
    },
    "iceIn": {
      "median": "11-28",
      "earliest": "1991-11-06",
      "latest": "1998-12-13",
      "records": 31
    },
    "iceOut": {
      "median": "04-30",
      "earliest": "2012-03-28",
      "latest": "1950-05-23",
      "records": 287
    }
  },
  {
    "id": "69069400",
    "slug": "rainy-lake",
    "name": "Rainy Lake",
    "aliases": [],
    "county": "St. Louis",
    "nearestCommunity": "International Falls",
    "acres": 210200,
    "maxDepthFt": 161,
    "shallowPercent": null,
    "sharedWith": "Canada",
    "latitude": 48.5755,
    "longitude": -92.9892,
    "bounds": {
      "west": -93.4262,
      "south": 48.4947,
      "east": -92.5522,
      "north": 48.6563
    },
    "iceIn": null,
    "iceOut": {
      "median": "05-04",
      "earliest": "2012-04-06",
      "latest": "1950-05-22",
      "records": 107
    }
  },
  {
    "id": "11030500",
    "slug": "gull-lake",
    "name": "Gull Lake",
    "aliases": [
      "Brainerd"
    ],
    "county": "Cass",
    "nearestCommunity": "Nisswa",
    "acres": 10010,
    "maxDepthFt": 80,
    "shallowPercent": 34,
    "sharedWith": null,
    "latitude": 46.448,
    "longitude": -94.3568,
    "bounds": {
      "west": -94.43,
      "south": 46.3731,
      "east": -94.2836,
      "north": 46.523
    },
    "iceIn": {
      "median": "12-01",
      "earliest": "1959-11-14",
      "latest": "1998-12-22",
      "records": 40
    },
    "iceOut": {
      "median": "04-21",
      "earliest": "2024-03-17",
      "latest": "1950-05-18",
      "records": 98
    }
  },
  {
    "id": "56024200",
    "slug": "otter-tail-lake",
    "name": "Otter Tail Lake",
    "aliases": [
      "Ottertail"
    ],
    "county": "Otter Tail",
    "nearestCommunity": "Ottertail",
    "acres": 14079,
    "maxDepthFt": 120,
    "shallowPercent": 48,
    "sharedWith": null,
    "latitude": 46.4005,
    "longitude": -95.6632,
    "bounds": {
      "west": -95.7608,
      "south": 46.3501,
      "east": -95.5655,
      "north": 46.451
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-16",
      "earliest": "2024-03-16",
      "latest": "2013-05-13",
      "records": 51
    }
  },
  {
    "id": "04013002",
    "slug": "lake-bemidji",
    "name": "Lake Bemidji",
    "aliases": [
      "Bemidji"
    ],
    "county": "Beltrami",
    "nearestCommunity": "Lavinia (Beltrami)",
    "acres": 6596,
    "maxDepthFt": 76,
    "shallowPercent": 28,
    "sharedWith": null,
    "latitude": 47.5033,
    "longitude": -94.8478,
    "bounds": {
      "west": -94.8852,
      "south": 47.4562,
      "east": -94.8104,
      "north": 47.5504
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "10005900",
    "slug": "lake-waconia",
    "name": "Lake Waconia",
    "aliases": [
      "Waconia"
    ],
    "county": "Carver",
    "nearestCommunity": "Waconia",
    "acres": 3080,
    "maxDepthFt": 37,
    "shallowPercent": 58,
    "sharedWith": null,
    "latitude": 44.869,
    "longitude": -93.7853,
    "bounds": {
      "west": -93.8193,
      "south": 44.8486,
      "east": -93.7512,
      "north": 44.8895
    },
    "iceIn": {
      "median": "12-01",
      "earliest": "1991-11-07",
      "latest": "2020-12-24",
      "records": 106
    },
    "iceOut": {
      "median": "04-10",
      "earliest": "2017-03-07",
      "latest": "2018-05-04",
      "records": 103
    }
  },
  {
    "id": "03038100",
    "slug": "detroit-lake",
    "name": "Detroit Lake",
    "aliases": [
      "Big Detroit",
      "Detroit Lakes"
    ],
    "county": "Becker",
    "nearestCommunity": "Detroit Lakes",
    "acres": 3067,
    "maxDepthFt": 89,
    "shallowPercent": 61,
    "sharedWith": null,
    "latitude": 46.7884,
    "longitude": -95.8343,
    "bounds": {
      "west": -95.8746,
      "south": 46.7666,
      "east": -95.794,
      "north": 46.8102
    },
    "iceIn": {
      "median": "11-24",
      "earliest": "1919-10-25",
      "latest": "1999-12-16",
      "records": 135
    },
    "iceOut": {
      "median": "04-21",
      "earliest": "1910-03-23",
      "latest": "1950-05-17",
      "records": 266
    }
  },
  {
    "id": "34007900",
    "slug": "green-lake-spicer",
    "name": "Green Lake (Spicer)",
    "aliases": [
      "Green Lake"
    ],
    "county": "Kandiyohi",
    "nearestCommunity": "Spicer",
    "acres": 5569,
    "maxDepthFt": 110,
    "shallowPercent": 38,
    "sharedWith": null,
    "latitude": 45.2519,
    "longitude": -94.9047,
    "bounds": {
      "west": -94.9504,
      "south": 45.2233,
      "east": -94.8589,
      "north": 45.2804
    },
    "iceIn": {
      "median": "12-02",
      "earliest": "1932-11-17",
      "latest": "2024-01-04",
      "records": 102
    },
    "iceOut": {
      "median": "04-15",
      "earliest": "2024-03-15",
      "latest": "2013-05-08",
      "records": 200
    }
  },
  {
    "id": "61013000",
    "slug": "lake-minnewaska",
    "name": "Lake Minnewaska",
    "aliases": [
      "Glenwood"
    ],
    "county": "Pope",
    "nearestCommunity": "Long Beach",
    "acres": 8050,
    "maxDepthFt": 32,
    "shallowPercent": 41,
    "sharedWith": null,
    "latitude": 45.6235,
    "longitude": -95.459,
    "bounds": {
      "west": -95.5454,
      "south": 45.5857,
      "east": -95.3726,
      "north": 45.6613
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-15",
      "earliest": "2024-03-13",
      "latest": "2013-05-11",
      "records": 315
    }
  },
  {
    "id": "06015200",
    "slug": "big-stone-lake",
    "name": "Big Stone Lake",
    "aliases": [
      "Ortonville"
    ],
    "county": "Big Stone",
    "nearestCommunity": "Ortonville",
    "acres": 11984,
    "maxDepthFt": 16,
    "shallowPercent": null,
    "sharedWith": "South Dakota",
    "latitude": 45.4274,
    "longitude": -96.6278,
    "bounds": {
      "west": -96.8361,
      "south": 45.2741,
      "east": -96.4195,
      "north": 45.5807
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-10",
      "earliest": "2024-03-14",
      "latest": "2013-05-08",
      "records": 125
    }
  },
  {
    "id": "69084500",
    "slug": "lake-kabetogama",
    "name": "Lake Kabetogama",
    "aliases": [
      "Kab"
    ],
    "county": "St. Louis",
    "nearestCommunity": "Ray",
    "acres": 24034,
    "maxDepthFt": 80,
    "shallowPercent": 30,
    "sharedWith": null,
    "latitude": 48.4661,
    "longitude": -92.9576,
    "bounds": {
      "west": -93.1655,
      "south": 48.3851,
      "east": -92.7497,
      "north": 48.5471
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-30",
      "earliest": "2012-04-01",
      "latest": "1996-05-18",
      "records": 85
    }
  },
  {
    "id": "27010400",
    "slug": "medicine-lake",
    "name": "Medicine Lake",
    "aliases": [],
    "county": "Hennepin",
    "nearestCommunity": "Plymouth",
    "acres": 924,
    "maxDepthFt": 49,
    "shallowPercent": 47,
    "sharedWith": null,
    "latitude": 45.0088,
    "longitude": -93.4212,
    "bounds": {
      "west": -93.443,
      "south": 44.9917,
      "east": -93.3995,
      "north": 45.0258
    },
    "iceIn": {
      "median": "11-30",
      "earliest": "1991-11-07",
      "latest": "1998-12-21",
      "records": 116
    },
    "iceOut": {
      "median": "04-08",
      "earliest": "2024-03-07",
      "latest": "2018-05-02",
      "records": 142
    }
  },
  {
    "id": "82015900",
    "slug": "forest-lake",
    "name": "Forest Lake",
    "aliases": [],
    "county": "Washington",
    "nearestCommunity": "Forest Lake",
    "acres": 2271,
    "maxDepthFt": 37,
    "shallowPercent": 69,
    "sharedWith": null,
    "latitude": 45.2739,
    "longitude": -92.9461,
    "bounds": {
      "west": -92.9911,
      "south": 45.2486,
      "east": -92.9011,
      "north": 45.2992
    },
    "iceIn": {
      "median": "11-30",
      "earliest": "1991-11-04",
      "latest": "2001-12-20",
      "records": 40
    },
    "iceOut": {
      "median": "04-09",
      "earliest": "2024-03-03",
      "latest": "2013-05-02",
      "records": 102
    }
  },
  {
    "id": "25000100",
    "slug": "lake-pepin",
    "name": "Lake Pepin",
    "aliases": [
      "Mississippi River"
    ],
    "county": "Goodhue",
    "nearestCommunity": "Lake City",
    "acres": 12299,
    "maxDepthFt": 60,
    "shallowPercent": null,
    "sharedWith": "Wisconsin",
    "latitude": 44.4984,
    "longitude": -92.2802,
    "bounds": {
      "west": -92.4928,
      "south": 44.3953,
      "east": -92.0677,
      "north": 44.6015
    },
    "iceIn": {
      "median": "12-08",
      "earliest": "1882-11-02",
      "latest": "1890-12-30",
      "records": 54
    },
    "iceOut": {
      "median": "03-29",
      "earliest": "2000-02-29",
      "latest": "1843-05-20",
      "records": 110
    }
  },
  {
    "id": "77021500",
    "slug": "lake-osakis",
    "name": "Lake Osakis",
    "aliases": [
      "Osakis"
    ],
    "county": "Todd",
    "nearestCommunity": "Osakis",
    "acres": 6389,
    "maxDepthFt": 73,
    "shallowPercent": 53,
    "sharedWith": null,
    "latitude": 45.9092,
    "longitude": -95.1066,
    "bounds": {
      "west": -95.1756,
      "south": 45.861,
      "east": -95.0377,
      "north": 45.9575
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-19",
      "earliest": "2024-03-08",
      "latest": "1950-05-14",
      "records": 429
    }
  },
  {
    "id": "27003100",
    "slug": "bde-maka-ska",
    "name": "Bde Maka Ska",
    "aliases": [
      "Lake Calhoun"
    ],
    "county": "Hennepin",
    "nearestCommunity": "Minneapolis",
    "acres": 424,
    "maxDepthFt": 82,
    "shallowPercent": 27,
    "sharedWith": null,
    "latitude": 44.9421,
    "longitude": -93.312,
    "bounds": {
      "west": -93.3217,
      "south": 44.9327,
      "east": -93.3023,
      "north": 44.9515
    },
    "iceIn": {
      "median": "12-11",
      "earliest": "1996-11-25",
      "latest": "2015-12-31",
      "records": 57
    },
    "iceOut": {
      "median": "04-09",
      "earliest": "2017-03-07",
      "latest": "2018-05-01",
      "records": 97
    }
  },
  {
    "id": "18031000",
    "slug": "whitefish-lake",
    "name": "Whitefish Lake (Crosslake)",
    "aliases": [
      "Whitefish Chain"
    ],
    "county": "Crow Wing",
    "nearestCommunity": "Cross Lake",
    "acres": 7714,
    "maxDepthFt": 138,
    "shallowPercent": 39,
    "sharedWith": null,
    "latitude": 46.6915,
    "longitude": -94.2141,
    "bounds": {
      "west": -94.3034,
      "south": 46.664,
      "east": -94.1248,
      "north": 46.719
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-25",
      "earliest": "2021-04-07",
      "latest": "2013-05-14",
      "records": 22
    }
  },
  {
    "id": "70002600",
    "slug": "lower-prior-lake",
    "name": "Lower Prior Lake",
    "aliases": [
      "Prior Lake"
    ],
    "county": "Scott",
    "nearestCommunity": "Grainwood",
    "acres": 956,
    "maxDepthFt": 60,
    "shallowPercent": 62,
    "sharedWith": null,
    "latitude": 44.7327,
    "longitude": -93.41,
    "bounds": {
      "west": -93.442,
      "south": 44.717,
      "east": -93.3781,
      "north": 44.7485
    },
    "iceIn": {
      "median": "11-30",
      "earliest": "1976-11-14",
      "latest": "2001-12-26",
      "records": 44
    },
    "iceOut": null
  },
  {
    "id": "56078600",
    "slug": "pelican-lake-otter-tail",
    "name": "Pelican Lake (Otter Tail County)",
    "aliases": [
      "Pelican Lake"
    ],
    "county": "Otter Tail",
    "nearestCommunity": "Pelican Rapids",
    "acres": 3962,
    "maxDepthFt": 55,
    "shallowPercent": 41,
    "sharedWith": null,
    "latitude": 46.6993,
    "longitude": -96.02,
    "bounds": {
      "west": -96.0928,
      "south": 46.6792,
      "east": -95.9472,
      "north": 46.7193
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "13001200",
    "slug": "chisago-lake",
    "name": "Chisago Lake",
    "aliases": [],
    "county": "Chisago",
    "nearestCommunity": "Chisago City",
    "acres": 944,
    "maxDepthFt": 34,
    "shallowPercent": 74,
    "sharedWith": null,
    "latitude": 45.3606,
    "longitude": -92.872,
    "bounds": {
      "west": -92.8908,
      "south": 45.3385,
      "east": -92.8531,
      "north": 45.3828
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "37004600",
    "slug": "lac-qui-parle",
    "name": "Lac qui Parle",
    "aliases": [],
    "county": "Lac Qui Parle",
    "nearestCommunity": "Milan",
    "acres": 5741,
    "maxDepthFt": 15,
    "shallowPercent": 100,
    "sharedWith": null,
    "latitude": 45.0962,
    "longitude": -95.9794,
    "bounds": {
      "west": -96.1124,
      "south": 45.0071,
      "east": -95.8464,
      "north": 45.1853
    },
    "iceIn": null,
    "iceOut": null
  },
  {
    "id": "62000200",
    "slug": "bald-eagle-lake",
    "name": "Bald Eagle Lake",
    "aliases": [],
    "county": "Ramsey",
    "nearestCommunity": "White Bear Lake",
    "acres": 1049,
    "maxDepthFt": 36,
    "shallowPercent": 56,
    "sharedWith": null,
    "latitude": 45.1182,
    "longitude": -93.0141,
    "bounds": {
      "west": -93.0304,
      "south": 45.0954,
      "east": -92.9978,
      "north": 45.141
    },
    "iceIn": null,
    "iceOut": {
      "median": "04-08",
      "earliest": "2024-03-07",
      "latest": "2013-05-02",
      "records": 71
    }
  }
];

export const getLake = (slug: string) => minnesotaLakes.find((lake) => lake.slug === slug);
