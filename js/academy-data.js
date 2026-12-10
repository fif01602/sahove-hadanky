// VYGENEROVANÉ skriptom build_academy.py z puzzles.json — neupravuj ručne.
// Úloha: fen = pozícia, v ktorej je riešiteľ na ťahu; moves[0] = jeho ťah, ďalej striedavo súper/riešiteľ.
export const ACADEMY = [
 {
  "id": "c1",
  "icon": "🐣",
  "name": "Prvé maty",
  "desc": "Mat ukončí partiu okamžite. Nauč sa ho vidieť jedným ťahom.",
  "lessons": [
   {
    "id": "mat_dama",
    "icon": "♕",
    "name": "Mat dámou",
    "theory": "Dáma je najsilnejšia figúra — často dá mat sama, keď ju kryje iná figúra alebo kráľ. Hľadaj políčko tesne pri súperovom kráľovi.",
    "example": {
     "fen": "4rk1r/pp4p1/3q1p1p/2n5/8/P1P5/2P1Q1PP/1R2R1K1 w - - 0 25",
     "moves": [
      "e2e8"
     ],
     "rating": 399
    },
    "puzzles": [
     {
      "fen": "r4rk1/ppp3p1/3p1p2/3Pp1Q1/4P3/5q2/PPP2PRP/R6K w - - 0 19",
      "moves": [
       "g5g7"
      ],
      "rating": 400
     },
     {
      "fen": "5bk1/7p/p2P1p2/1pP1pP2/4P2Q/P6R/3q2r1/5K2 w - - 0 46",
      "moves": [
       "h4h7"
      ],
      "rating": 538
     },
     {
      "fen": "r1bq1rk1/pp3pp1/2pbp2p/8/3P4/2PQnN2/PPB2PPP/R4RK1 w - - 0 14",
      "moves": [
       "d3h7"
      ],
      "rating": 675
     },
     {
      "fen": "r1bq1rk1/2p3p1/pbn1p3/1p1pn1NQ/8/1NP5/PP3PPP/R1B2RK1 w - - 0 16",
      "moves": [
       "h5h7"
      ],
      "rating": 813
     },
     {
      "fen": "r4r2/3qbppk/p6p/2p1nP2/1p2nN2/4B1QP/PPP1N3/R5RK w - - 0 23",
      "moves": [
       "g3g7"
      ],
      "rating": 950
     }
    ]
   },
   {
    "id": "mat_veza",
    "icon": "♖",
    "name": "Mat vežou",
    "theory": "Veža dáva mat najčastejšie na okraji šachovnice — kráľ je uväznený za vlastnými pešiakmi alebo na krajnom rade.",
    "example": {
     "fen": "6k1/5ppb/p6p/8/BP2n3/2r1PN2/6PP/3R2K1 w - - 3 31",
     "moves": [
      "d1d8"
     ],
     "rating": 399
    },
    "puzzles": [
     {
      "fen": "3r2k1/5p1p/6p1/pp2BqPn/2r2P2/P1P5/1P5P/2KRR3 w - - 0 26",
      "moves": [
       "d1d8"
      ],
      "rating": 400
     },
     {
      "fen": "2kr3r/ppp2R1p/2n5/8/2B5/4Pb2/PP3P1P/R1BNK3 b Q - 0 13",
      "moves": [
       "d8d1"
      ],
      "rating": 550
     },
     {
      "fen": "6k1/R1R3p1/2p4p/2p2P2/2P2r2/1P6/Pr6/7K b - - 2 42",
      "moves": [
       "f4f1"
      ],
      "rating": 700
     },
     {
      "fen": "6k1/pRp2pp1/7p/2pb4/2p1B3/P6P/2P2PPK/3r4 w - - 2 27",
      "moves": [
       "b7b8"
      ],
      "rating": 850
     },
     {
      "fen": "5r1k/p5pp/8/3Qp3/7q/2NP2bP/PPP3P1/R1B4K b - - 0 20",
      "moves": [
       "f8f1"
      ],
      "rating": 1000
     }
    ]
   },
   {
    "id": "mat_lahka",
    "icon": "♘",
    "name": "Mat ľahkou figúrou",
    "theory": "Jazdec a strelec dávajú mat zriedkavejšie, ale o to krajšie. Jazdcov šach sa nedá zablokovať!",
    "example": {
     "fen": "rnbqkbnr/pp1pp3/6p1/4p3/3P4/3B4/PP3PPP/RNB1K1NR w KQkq - 0 9",
     "moves": [
      "d3g6"
     ],
     "rating": 400
    },
    "puzzles": [
     {
      "fen": "2kr4/ppp2p2/7p/n1Pp1b2/3P3P/P1N1RNp1/1P4P1/2KR4 b - - 0 26",
      "moves": [
       "a5b3"
      ],
      "rating": 503
     },
     {
      "fen": "r1br2nk/ppp3bp/6pN/2n2p2/4p3/2N3P1/PP2PPBP/R1B3K1 w - - 0 17",
      "moves": [
       "h6f7"
      ],
      "rating": 649
     },
     {
      "fen": "4r1rk/ppp2pqp/5p2/3P4/6n1/2P2NPb/P1PQBP1P/1R4RK b - - 6 18",
      "moves": [
       "g4f2"
      ],
      "rating": 800
     },
     {
      "fen": "1r1qkb1r/1p2np1p/p1npb1p1/2pNp3/2P1P3/PP1P1N2/1B3PPP/R2QKB1R w KQk - 0 10",
      "moves": [
       "d5f6"
      ],
      "rating": 950
     },
     {
      "fen": "r1b1kbn1/pp3pp1/8/2pNB3/2Pn3r/3P4/PP2NP1P/R2QKB1R b KQq - 0 13",
      "moves": [
       "d4f3"
      ],
      "rating": 1100
     }
    ]
   },
   {
    "id": "mat_rad",
    "icon": "🧱",
    "name": "Mat na poslednom rade",
    "theory": "Kráľ za neposunutými pešiakmi nemá kam ujsť. Veža alebo dáma na poslednom rade = mat.",
    "example": {
     "fen": "3b2k1/pp3ppp/5q2/8/5Bn1/6P1/PPP2P1P/R3R1K1 w - - 0 20",
     "moves": [
      "e1e8"
     ],
     "rating": 400
    },
    "puzzles": [
     {
      "fen": "4r2k/5Qpp/8/2P5/7q/7P/5PP1/6K1 w - - 0 40",
      "moves": [
       "f7e8"
      ],
      "rating": 501
     },
     {
      "fen": "8/5kp1/5n1p/8/P7/7r/4RPN1/5K2 b - - 0 39",
      "moves": [
       "h3h1"
      ],
      "rating": 652
     },
     {
      "fen": "1rb2k1r/ppN1ppbp/6p1/4n3/7P/5N2/PPP3P1/2KR1B1R w - - 6 16",
      "moves": [
       "d1d8"
      ],
      "rating": 801
     },
     {
      "fen": "8/R6p/8/2pB4/3b4/2k5/PR1r2PP/7K b - - 0 34",
      "moves": [
       "d2d1"
      ],
      "rating": 951
     },
     {
      "fen": "8/3k1r2/p2p4/1p2Q3/6b1/8/1P4PP/5R1K b - - 0 34",
      "moves": [
       "f7f1"
      ],
      "rating": 1104
     }
    ]
   },
   {
    "id": "mat_mix",
    "icon": "💀",
    "name": "Mat v 1 — mix",
    "theory": "Teraz všetko dokopy. Pred každým ťahom skontroluj všetky šachy — mat je medzi nimi!",
    "example": {
     "fen": "r2q1r2/4bp1k/p3p2B/3p2Q1/1p2n3/8/PP3PPP/3RR1K1 w - - 0 22",
     "moves": [
      "g5g7"
     ],
     "rating": 800
    },
    "puzzles": [
     {
      "fen": "r1b3k1/pp4q1/2p2bQ1/8/2PP1p2/5N2/PP2RP1P/6K1 w - - 1 29",
      "moves": [
       "e2e8"
      ],
      "rating": 900
     },
     {
      "fen": "rnb2rk1/ppp1pp1p/3b2p1/8/6N1/2B5/P1P2PPP/1R2KB1R w K - 6 14",
      "moves": [
       "g4h6"
      ],
      "rating": 1012
     },
     {
      "fen": "4R3/8/8/8/4p1P1/7K/5k2/4r3 b - - 0 81",
      "moves": [
       "e1h1"
      ],
      "rating": 1125
     },
     {
      "fen": "1Q6/3q1p2/4k1p1/7p/5P1P/6PK/8/8 w - - 3 63",
      "moves": [
       "b8e5"
      ],
      "rating": 1238
     },
     {
      "fen": "rn2qr2/pp2bkpn/2p1b2p/3p1P2/6PB/2NP4/PPP1Q2P/R3KB1R w KQ - 0 15",
      "moves": [
       "e2e6"
      ],
      "rating": 1350
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "7r/Pb1k1p1p/4p1p1/3qP3/2pP1P2/4Q3/6PP/R2R2K1 b - - 4 30",
    "moves": [
     "d5g2"
    ],
    "rating": 540
   },
   {
    "fen": "4k2r/3b1ppp/p2bpn2/1pp1q3/8/2N2B2/PPPP1PPP/R1BQ1RK1 b k - 2 13",
    "moves": [
     "e5h2"
    ],
    "rating": 630
   },
   {
    "fen": "2n5/3k2p1/3p3p/3Kp2P/1N2P1P1/3P4/8/8 b - - 0 54",
    "moves": [
     "c8b6"
    ],
    "rating": 720
   },
   {
    "fen": "2r1R1rk/p1p2Qpp/6p1/1q4Pn/8/7P/P4P2/4R1K1 w - - 3 30",
    "moves": [
     "f7g8"
    ],
    "rating": 810
   },
   {
    "fen": "1R6/p2r2kp/4q1p1/5p2/1Q2p2P/2P3P1/P4P2/6K1 w - - 8 37",
    "moves": [
     "b4f8"
    ],
    "rating": 900
   },
   {
    "fen": "rk4r1/pb3Rp1/1ppNn2p/4P3/7P/4B3/PPP3P1/6K1 w - - 0 27",
    "moves": [
     "f7b7"
    ],
    "rating": 990
   },
   {
    "fen": "r3k1nr/ppp2ppp/8/8/4P3/2Pn1Qq1/PP1P2B1/RNB2K1R b kq - 5 13",
    "moves": [
     "g3e1"
    ],
    "rating": 1080
   },
   {
    "fen": "r2qkb1r/pp2pp1p/1np2p2/5b2/3PN3/5N2/PPP1QPPP/R3KB1R w KQkq - 3 9",
    "moves": [
     "e4f6"
    ],
    "rating": 1170
   },
   {
    "fen": "rn1q2r1/pb3p2/1p2pPk1/3pP3/8/2p2N2/PPP2P2/R3KB1R w KQ - 0 18",
    "moves": [
     "f1d3"
    ],
    "rating": 1260
   },
   {
    "fen": "r1b1kb1r/pp2pppp/5n2/2PNn3/8/5N2/PqP1PPPP/R2QKB1R w KQkq - 0 8",
    "moves": [
     "d5c7"
    ],
    "rating": 1349
   }
  ]
 },
 {
  "id": "c2",
  "icon": "🎯",
  "name": "Ber, čo visí",
  "desc": "Nechránená figúra je darček. Nauč sa ho nevynechať.",
  "lessons": [
   {
    "id": "visi1",
    "icon": "🎯",
    "name": "Visiaca figúra",
    "theory": "Figúra, ktorú nič nechráni, „visí“. Pred každým ťahom sa spýtaj: čo môžem zobrať zadarmo?",
    "example": {
     "fen": "rnb1k2r/p2pppbp/6p1/1q2P3/3P4/2Q2N2/PP3PPP/R1B1K2R w KQkq - 0 11",
     "moves": [
      "c3c8"
     ],
     "rating": 400
    },
    "puzzles": [
     {
      "fen": "rn3bkr/ppp3pp/4bP2/6q1/2Q5/2P5/PP3PPP/RN2K2R w KQ - 2 14",
      "moves": [
       "c4e6"
      ],
      "rating": 499
     },
     {
      "fen": "r1b1r1k1/p4ppp/2Q5/np6/5N2/P3BPP1/1q4B1/4RK2 w - - 2 25",
      "moves": [
       "c6e8"
      ],
      "rating": 623
     },
     {
      "fen": "r4rk1/p4pp1/3P3p/1p1Q3n/7q/1BP2P1b/PP5P/RNB1R1K1 b - - 2 18",
      "moves": [
       "h4e1"
      ],
      "rating": 750
     },
     {
      "fen": "r1q5/5pkp/p5p1/3br3/5Q2/PP2P1P1/5P1P/5RK1 w - - 0 25",
      "moves": [
       "f4e5",
       "g7g8",
       "e5d5"
      ],
      "rating": 874
     },
     {
      "fen": "5r1k/5p1p/p3b3/7n/1Q3b1q/8/PP3RP1/6K1 w - - 0 35",
      "moves": [
       "b4f8"
      ],
      "rating": 999
     }
    ]
   },
   {
    "id": "visi2",
    "icon": "🎁",
    "name": "Visiaca figúra II",
    "theory": "Niekedy visiaca figúra nie je hneď na očiach — hľadaj ďaleké ťahy strelcov, veží a dámy.",
    "example": {
     "fen": "6k1/1Q4p1/p1p4p/3pP3/P3bq2/2N4P/1P4P1/5B1K b - - 2 26",
     "moves": [
      "f4f1",
      "h1h2",
      "f1g2"
     ],
     "rating": 900
    },
    "puzzles": [
     {
      "fen": "6k1/6p1/3P1p2/3q1P2/6PQ/6B1/r3r3/3R3K w - - 0 58",
      "moves": [
       "d1d5",
       "a2a1",
       "g3e1"
      ],
      "rating": 1001
     },
     {
      "fen": "4k1qQ/pb1r3p/1p1P4/5p2/6pN/6B1/PP3PPP/6K1 w - - 0 31",
      "moves": [
       "h8g8"
      ],
      "rating": 1112
     },
     {
      "fen": "2r1k2r/pp2bpp1/4p3/P2pP2p/1P1NnP2/2Pq4/6PP/R2QBR1K b k - 2 21",
      "moves": [
       "d3f1"
      ],
      "rating": 1225
     },
     {
      "fen": "2k4r/1bp5/1p1p1q2/pP1Pp2p/P4P1Q/4N3/2P3rK/R4R2 w - - 0 28",
      "moves": [
       "e3g2",
       "f6h4",
       "g2h4"
      ],
      "rating": 1337
     },
     {
      "fen": "7k/p4B1p/1p4p1/2qb4/8/3p4/Pb1Q2PP/4n2K w - - 0 32",
      "moves": [
       "d2b2",
       "c5c3",
       "b2c3"
      ],
      "rating": 1451
     }
    ]
   },
   {
    "id": "chytena",
    "icon": "🪤",
    "name": "Chytená figúra",
    "theory": "Figúra, ktorá nemá kam ustúpiť, je chytená. Napadni ju a ona padne.",
    "example": {
     "fen": "8/2k5/3p4/1N1Pp3/2n1P1p1/2P3P1/2K5/8 b - - 0 52",
     "moves": [
      "c7b6",
      "b5a3",
      "c4a3"
     ],
     "rating": 832
    },
    "puzzles": [
     {
      "fen": "5k2/2p4n/7P/5K2/8/pB6/8/8 w - - 5 47",
      "moves": [
       "f5g6",
       "f8e7",
       "g6h7",
       "a3a2",
       "b3a2"
      ],
      "rating": 904
     },
     {
      "fen": "7b/8/7P/p2k2P1/1p6/1P1K4/P7/8 w - - 1 48",
      "moves": [
       "g5g6",
       "d5e6",
       "g6g7",
       "h8g7",
       "h6g7"
      ],
      "rating": 1076
     },
     {
      "fen": "rnb1kb1r/pp1p1pp1/4p2p/2p1Pq2/2PP4/7N/PP3PPP/RN1QKB1R w KQkq - 3 8",
      "moves": [
       "f1d3",
       "f5d3",
       "d1d3"
      ],
      "rating": 1249
     },
     {
      "fen": "r2qk2r/1Qp3p1/p1nbbn1p/3p1p2/3P4/P1N1PN1P/1PPB1P2/R3KB1R b KQkq - 0 13",
      "moves": [
       "c6a5",
       "b7a8",
       "d8a8"
      ],
      "rating": 1425
     },
     {
      "fen": "r1b1k1nr/pp1n1ppp/3Qp3/2B5/2P5/8/PP2BP1P/2KR2Nq w kq - 0 12",
      "moves": [
       "e2f3",
       "h1g1",
       "d1g1"
      ],
      "rating": 1599
     }
    ]
   },
   {
    "id": "obranca",
    "icon": "🛡",
    "name": "Odstráň obrancu",
    "theory": "Keď figúru chráni len jeden obranca, zober ho — a figúra zostane bez ochrany.",
    "example": {
     "fen": "6k1/6bp/4p1p1/p2pP3/q2Q2P1/P6P/1P1R3K/8 b - - 0 36",
     "moves": [
      "a4d4",
      "d2d4",
      "g7e5",
      "h2g2",
      "e5d4"
     ],
     "rating": 865
    },
    "puzzles": [
     {
      "fen": "r2r2k1/1b2bppp/p1n2n2/1pp1N3/5P2/7P/PPP3P1/RNB1RBK1 w - - 1 15",
      "moves": [
       "e5c6",
       "b7c6",
       "e1e7"
      ],
      "rating": 903
     },
     {
      "fen": "r2qkb1r/pp1b1ppp/2n1pn2/1B6/Q2NP3/6N1/PP1P1PPP/R1B1K2R b KQkq - 0 10",
      "moves": [
       "c6d4",
       "a4d4",
       "d7b5"
      ],
      "rating": 1114
     },
     {
      "fen": "4rrk1/p1q3pp/3bb3/Np1n1p2/1Ppp1P2/P2P1QNP/2PB2P1/R3R1K1 w - - 2 21",
      "moves": [
       "e1e6",
       "e8e6",
       "f3d5"
      ],
      "rating": 1299
     },
     {
      "fen": "r1b1k2r/pppq1pp1/2np1n1p/bQ1Bp3/4P3/B1PP1N2/P4PPP/RN2K2R w KQkq - 4 11",
      "moves": [
       "d5c6",
       "d7c6",
       "b5a5",
       "b7b6",
       "a5b4"
      ],
      "rating": 1499
     },
     {
      "fen": "2k3r1/pp1q1p2/2pb1prp/3p4/1P1P4/2PQ1N1P/P4PP1/R5RK b - - 2 20",
      "moves": [
       "g6g2",
       "g1g2",
       "d7h3",
       "g2h2",
       "d6h2"
      ],
      "rating": 1703
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "r5k1/p4p1p/3p1Pp1/qp6/2p1Q3/5N2/6PP/r4NK1 w - - 0 29",
    "moves": [
     "e4a8",
     "a5d8",
     "a8d8"
    ],
    "rating": 825
   },
   {
    "fen": "5r1k/4P2p/p5pP/1p3p2/1P1pq3/8/P4PP1/2R3K1 w - - 0 38",
    "moves": [
     "e7f8q"
    ],
    "rating": 923
   },
   {
    "fen": "4r1k1/ppp2pp1/7p/8/5qbP/2PB2r1/PPQ4K/R3R3 w - - 0 23",
    "moves": [
     "e1e8"
    ],
    "rating": 1019
   },
   {
    "fen": "rn1b1rk1/pp3ppp/5n2/1p2p3/2P5/4PBP1/PP3P1P/R1B2RK1 w - - 0 13",
    "moves": [
     "f3b7",
     "b8d7",
     "b7a8"
    ],
    "rating": 1117
   },
   {
    "fen": "r1bq1k1r/p4pp1/5P1p/8/2p5/2b5/PPP3PP/R1BQR1K1 w - - 2 14",
    "moves": [
     "d1d8"
    ],
    "rating": 1214
   },
   {
    "fen": "r3k2r/p1bN2pp/2p1Rp2/3p3b/3P1q2/2N4P/PPPQ1PP1/R5K1 b kq - 0 16",
    "moves": [
     "e8d7",
     "d2f4",
     "c7f4"
    ],
    "rating": 1311
   },
   {
    "fen": "2r3k1/2q1pp1p/p2p2p1/1p1P4/2n5/P3Q2P/2rB1PP1/2R1R1K1 w - - 2 26",
    "moves": [
     "c1c2",
     "c4e3",
     "c2c7"
    ],
    "rating": 1408
   },
   {
    "fen": "r1bqk2r/pp1p1ppp/2n5/8/2B1p3/P1nQ1N2/2P2PPP/R1B1K2R w KQkq - 0 11",
    "moves": [
     "d3c3",
     "d8a5",
     "c3a5"
    ],
    "rating": 1506
   },
   {
    "fen": "r1bqr1k1/p2nbpp1/4p2p/7n/P1PPp3/1Np2NB1/2B1QPPP/R3K2R w KQ - 0 16",
    "moves": [
     "e2e4",
     "d7f6",
     "e4a8"
    ],
    "rating": 1603
   },
   {
    "fen": "1r4k1/2p2p2/1p2p1p1/p3P2p/1PpPNP1q/P1P2K2/6P1/2R1R3 w - - 3 35",
    "moves": [
     "e4f6",
     "g8g7",
     "e1h1",
     "h4f6",
     "e5f6"
    ],
    "rating": 1700
   }
  ]
 },
 {
  "id": "c3",
  "icon": "🍴",
  "name": "Vidličky",
  "desc": "Jeden ťah, dva útoky. Súper zachráni len jednu figúru.",
  "lessons": [
   {
    "id": "vid_jazdec",
    "icon": "♘",
    "name": "Vidlička jazdcom",
    "theory": "Jazdec je kráľ vidličiek — skáče a napáda figúry, ktoré ho nemôžu zobrať späť. Najsilnejšia je vidlička so šachom.",
    "example": {
     "fen": "6k1/p7/1p2np2/7R/P1P5/8/5PK1/8 b - - 0 45",
     "moves": [
      "e6f4",
      "g2f3",
      "f4h5"
     ],
     "rating": 507
    },
    "puzzles": [
     {
      "fen": "3N4/6k1/p3p1pp/2P5/5rPn/1P5P/P6K/8 w - - 1 37",
      "moves": [
       "d8e6",
       "g7f6",
       "e6f4"
      ],
      "rating": 599
     },
     {
      "fen": "2r2r2/p4pkp/1p2p1p1/q7/2RP2P1/1Qn1PN1P/P4P2/2R3K1 b - - 1 26",
      "moves": [
       "c3e2",
       "g1g2",
       "e2c1"
      ],
      "rating": 763
     },
     {
      "fen": "7r/pp2k2P/4pb2/3p4/3P1B1N/2P4K/PP6/8 w - - 1 36",
      "moves": [
       "h4g6",
       "e7f7",
       "g6h8"
      ],
      "rating": 925
     },
     {
      "fen": "8/5p2/5P2/8/r1kpK1P1/3N2P1/8/8 w - - 6 68",
      "moves": [
       "d3b2",
       "c4b5",
       "b2a4"
      ],
      "rating": 1087
     },
     {
      "fen": "r1b1kb2/pppp3p/6p1/3P4/1n1Qqp2/8/PP1PNPPP/R1B1KB1R b KQq - 5 11",
      "moves": [
       "b4c2",
       "e1d1",
       "c2d4"
      ],
      "rating": 1250
     }
    ]
   },
   {
    "id": "vid_dama",
    "icon": "♕",
    "name": "Vidlička dámou",
    "theory": "Dáma napáda vo všetkých smeroch naraz. Hľadaj šach, ktorý zároveň napadne nechránenú figúru.",
    "example": {
     "fen": "6k1/p6p/2p3p1/2q5/3rpQP1/1P1pRP1P/P2R4/6K1 b - - 0 31",
     "moves": [
      "c5c1",
      "d2d1",
      "c1d1"
     ],
     "rating": 556
    },
    "puzzles": [
     {
      "fen": "r2r2k1/1p3p2/p1b1pPpQ/4B2p/2pP4/2q5/P1B2RPP/4R2K b - - 1 26",
      "moves": [
       "c3e1",
       "f2f1",
       "e1f1"
      ],
      "rating": 649
     },
     {
      "fen": "rn4k1/1b4p1/p2p4/4p2Q/1p2q3/8/PPP2RPP/R1B4K b - - 4 24",
      "moves": [
       "e4e1",
       "f2f1",
       "e1f1"
      ],
      "rating": 813
     },
     {
      "fen": "r4rk1/6pp/p4p2/2b1pq2/Pp6/6B1/1PP1QPPP/R4RK1 w - - 0 20",
      "moves": [
       "e2c4",
       "g8h8",
       "c4c5"
      ],
      "rating": 975
     },
     {
      "fen": "3q2k1/7p/p1b2Pp1/4p1P1/2PbN1Q1/3Bp1K1/P7/8 w - - 0 41",
      "moves": [
       "g4e6",
       "g8f8",
       "e6c6"
      ],
      "rating": 1137
     },
     {
      "fen": "7k/6p1/7p/8/4Q3/1q4P1/p4P2/N1K5 b - - 5 61",
      "moves": [
       "b3c3",
       "c1d1",
       "c3a1"
      ],
      "rating": 1300
     }
    ]
   },
   {
    "id": "vid_pesiak",
    "icon": "♙",
    "name": "Vidlička pešiakom",
    "theory": "Najlacnejšia figúra napáda dve drahšie — súper stratí materiál, nech urobí čokoľvek.",
    "example": {
     "fen": "8/3b1k2/p7/1p2PP1p/2p1K1p1/2P3P1/PP5P/8 w - - 1 36",
     "moves": [
      "e5e6",
      "d7e6",
      "f5e6"
     ],
     "rating": 678
    },
    "puzzles": [
     {
      "fen": "8/1k1n4/8/1PPK4/8/8/8/8 w - - 1 78",
      "moves": [
       "c5c6",
       "b7b6",
       "c6d7"
      ],
      "rating": 712
     },
     {
      "fen": "4q1k1/6P1/4PPK1/8/4N3/8/8/8 w - - 5 89",
      "moves": [
       "f6f7",
       "e8f7",
       "e6f7"
      ],
      "rating": 812
     },
     {
      "fen": "r3qrk1/1pbb4/1np5/p2pPppN/P2P2P1/1P1Q1N1B/5P2/R4RK1 b - - 0 23",
      "moves": [
       "f5g4",
       "h5f6",
       "f8f6"
      ],
      "rating": 1000
     },
     {
      "fen": "r3brk1/5pp1/p2qpn1p/P2pn3/2pP4/2P1PN2/5PPP/RB1QK2R w KQ - 0 17",
      "moves": [
       "d4e5",
       "d6e7",
       "e5f6"
      ],
      "rating": 1205
     },
     {
      "fen": "r2r2k1/1pq1b1pp/p1n1pn2/3pp1B1/4P3/3Q1NNP/PPP2PP1/R3R1K1 b - - 3 16",
      "moves": [
       "d5e4",
       "d3b3",
       "e4f3"
      ],
      "rating": 1398
     }
    ]
   },
   {
    "id": "vid_ostatne",
    "icon": "♖",
    "name": "Vidlička vežou, strelcom aj kráľom",
    "theory": "Vidličku vie urobiť každá figúra — aj kráľ! Hľadaj dve nechránené figúry na jednej línii útoku.",
    "example": {
     "fen": "3q2k1/5ppp/p2p4/2pP4/2P5/4R1Pb/P3QP1P/1r3BK1 w - - 3 25",
     "moves": [
      "e3e8",
      "d8e8",
      "e2e8"
     ],
     "rating": 701
    },
    "puzzles": [
     {
      "fen": "2k4b/pp3p1P/4p3/4nr2/2p5/5P2/P3K3/6RR w - - 3 39",
      "moves": [
       "g1g8",
       "c8c7",
       "g8h8"
      ],
      "rating": 800
     },
     {
      "fen": "2k5/n1p2Bpp/1p6/p3P3/7P/P5Pn/1BPr4/2R2K2 b - - 2 34",
      "moves": [
       "d2f2",
       "f1e1",
       "f2f7"
      ],
      "rating": 975
     },
     {
      "fen": "4k3/n6p/1p2p1b1/pP2N3/6PP/r3BP2/4B1K1/5R2 b - - 0 32",
      "moves": [
       "a3e3",
       "g2f2",
       "e3e5"
      ],
      "rating": 1150
     },
     {
      "fen": "4rrk1/pp2Qp1p/1qp3p1/2n5/2B5/8/PPP2PPP/3R1RK1 w - - 5 17",
      "moves": [
       "c4f7",
       "f8f7",
       "e7e8"
      ],
      "rating": 1327
     },
     {
      "fen": "8/8/5k2/2BP4/2P1b1p1/p3N3/6PK/r7 w - - 1 49",
      "moves": [
       "c5d4",
       "f6g5",
       "d4a1"
      ],
      "rating": 1496
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "8/7k/1pP5/1P6/4rp1P/5N2/4nPPK/8 w - - 3 41",
    "moves": [
     "f3g5",
     "h7g6",
     "g5e4"
    ],
    "rating": 662
   },
   {
    "fen": "8/1b4k1/p5p1/4Rp2/2p5/P1N3r1/1P4P1/6K1 w - - 2 44",
    "moves": [
     "e5e7",
     "g7h6",
     "e7b7"
    ],
    "rating": 755
   },
   {
    "fen": "8/2N5/3r1k1p/3Ppp2/8/3r1PKP/4R3/8 w - - 4 63",
    "moves": [
     "c7e8",
     "f6g6",
     "e8d6"
    ],
    "rating": 848
   },
   {
    "fen": "3r4/1p4k1/6b1/p2Pn1N1/2P1p2R/P7/5PP1/6K1 w - - 2 33",
    "moves": [
     "g5e6",
     "g7f6",
     "e6d8"
    ],
    "rating": 941
   },
   {
    "fen": "8/4k2p/5p2/8/1K1R3P/4nP1B/P3r3/8 b - - 0 43",
    "moves": [
     "e3c2",
     "b4c5",
     "c2d4"
    ],
    "rating": 1034
   },
   {
    "fen": "5r2/rB4kp/2n1b1p1/4qp2/NN1n4/3Pp1P1/4P2P/R3QRK1 w - - 0 25",
    "moves": [
     "b4c6",
     "d4c6",
     "b7c6"
    ],
    "rating": 1128
   },
   {
    "fen": "rnbqk2r/ppp2ppp/8/2b1p3/2B1P3/2N5/PPPP2PN/R1BQKR2 b Qkq - 0 8",
    "moves": [
     "d8h4",
     "e1e2",
     "h4h2"
    ],
    "rating": 1221
   },
   {
    "fen": "4r3/4kp1R/1R2B3/8/2pb4/r2P1b2/3K4/8 w - - 0 43",
    "moves": [
     "h7f7",
     "e7d8",
     "b6d6"
    ],
    "rating": 1314
   },
   {
    "fen": "q5k1/pp2b2p/4n1pQ/1P1pBp2/3P4/P7/5PPP/2R3K1 b - - 0 33",
    "moves": [
     "e7g5",
     "h6h3",
     "g5c1"
    ],
    "rating": 1407
   },
   {
    "fen": "r2q1rk1/pp2bppp/2pnp3/3p4/3PNB2/P1PQPN1P/1P3PP1/R4RK1 b - - 0 14",
    "moves": [
     "d5e4",
     "d3d1",
     "e4f3"
    ],
    "rating": 1498
   }
  ]
 },
 {
  "id": "c4",
  "icon": "📌",
  "name": "Väzby a napichnutia",
  "desc": "Figúry na jednej línii sú zraniteľné.",
  "lessons": [
   {
    "id": "vazba1",
    "icon": "📌",
    "name": "Väzba",
    "theory": "Zviazaná figúra nemôže ťahať, lebo by odkryla kráľa alebo cennejšiu figúru za sebou. Napadni ju ešte raz!",
    "example": {
     "fen": "6k1/1br2rpp/pn3q2/1p6/1P6/P3P3/B2R1PPP/3R2K1 w - - 0 26",
     "moves": [
      "d2d8",
      "f6d8",
      "d1d8"
     ],
     "rating": 707
    },
    "puzzles": [
     {
      "fen": "4r3/pQ4pk/1pP3N1/3p4/3b4/8/P1P2RPP/6K1 b - - 0 28",
      "moves": [
       "e8e1"
      ],
      "rating": 800
     },
     {
      "fen": "r4r2/1b1qbpk1/p2p2p1/4P3/3N1Bnp/3B3Q/1PP3PP/4RR1K b - - 1 30",
      "moves": [
       "g4f2",
       "f1f2",
       "d7h3"
      ],
      "rating": 924
     },
     {
      "fen": "rn2kbnr/pp3ppp/2p1p3/q2p4/2PP1B2/4PN2/PP1Q1PPP/1R2KB1R b Kkq - 2 7",
      "moves": [
       "f8b4",
       "d2b4",
       "a5b4"
      ],
      "rating": 1050
     },
     {
      "fen": "r4r2/p1pq3k/7p/2R1Q3/P2P4/4PbP1/5P1P/R5K1 w - - 11 26",
      "moves": [
       "c5c7",
       "d7c7",
       "e5c7"
      ],
      "rating": 1175
     },
     {
      "fen": "q4rk1/2pp1p1p/p3p1p1/bp2P3/3Q4/P1N2P2/1PP3PP/R4RK1 b - - 0 20",
      "moves": [
       "a5b6",
       "d4b6",
       "c7b6"
      ],
      "rating": 1300
     }
    ]
   },
   {
    "id": "vazba2",
    "icon": "🧷",
    "name": "Väzba II",
    "theory": "Väzbu môžeš vytvoriť aj zneužiť. Zviazaná figúra je zlý obranca — to, čo „chráni“, v skutočnosti nechráni.",
    "example": {
     "fen": "8/3pN3/5p2/4n1k1/PR2P2p/7P/1Pr3PK/8 b - - 4 42",
     "moves": [
      "e5f3",
      "h2h1",
      "c2c1"
     ],
     "rating": 1203
    },
    "puzzles": [
     {
      "fen": "1r4k1/R4ppp/8/8/5R2/1P2p1P1/1PP1rnBP/6K1 b - - 0 26",
      "moves": [
       "e2e1",
       "g2f1",
       "f2h3",
       "g1g2",
       "h3f4"
      ],
      "rating": 1300
     },
     {
      "fen": "2B3k1/7p/2Np2p1/1Pn1p2n/2P1P3/P3Qq2/5P2/4RK2 b - - 0 28",
      "moves": [
       "h5g3",
       "f1g1",
       "f3h1"
      ],
      "rating": 1412
     },
     {
      "fen": "2rqrbk1/pp3ppp/8/3p1N2/3NnnQ1/2P4P/PP3PP1/R4RK1 w - - 0 23",
      "moves": [
       "f5h6",
       "g8h8",
       "h6f7"
      ],
      "rating": 1525
     },
     {
      "fen": "r2r2k1/3q1pp1/p3pn1p/1pp5/1n2P3/4QN2/PPP1NPPP/R1R3K1 b - - 4 17",
      "moves": [
       "b4c2",
       "c1c2",
       "d7d1",
       "f3e1",
       "d1a1"
      ],
      "rating": 1638
     },
     {
      "fen": "3rr1k1/ppp3pp/2p5/5Nq1/4P3/2P4P/PP2QKP1/R3R3 b - - 0 18",
      "moves": [
       "d8d2",
       "e2d2",
       "g5d2"
      ],
      "rating": 1750
     }
    ]
   },
   {
    "id": "napich",
    "icon": "🗡",
    "name": "Napichnutie",
    "theory": "Opak väzby: vpredu stojí cennejšia figúra. Keď uhne, zoberieš tú za ňou.",
    "example": {
     "fen": "7R/8/5pk1/1pp1b3/4P3/2pK4/2N3r1/8 w - - 0 64",
     "moves": [
      "h8g8",
      "g6f7",
      "g8g2"
     ],
     "rating": 801
    },
    "puzzles": [
     {
      "fen": "6K1/p6P/5k2/8/Pp6/8/1q6/8 w - - 0 57",
      "moves": [
       "h7h8q",
       "f6f5",
       "h8b2"
      ],
      "rating": 899
     },
     {
      "fen": "8/8/r1P1p1k1/5p2/1R1P4/4PP2/6r1/2R1K3 b - - 0 37",
      "moves": [
       "g2g1",
       "e1f2",
       "g1c1"
      ],
      "rating": 1075
     },
     {
      "fen": "8/5k2/8/3K2R1/r5P1/8/8/8 b - - 20 71",
      "moves": [
       "a4a5",
       "d5e4",
       "a5g5"
      ],
      "rating": 1250
     },
     {
      "fen": "8/3k1r2/3b3p/7P/3NK3/8/8/4R3 b - - 5 58",
      "moves": [
       "f7e7",
       "e4f3",
       "e7e1"
      ],
      "rating": 1426
     },
     {
      "fen": "r5k1/7p/4p1p1/3p4/1P4P1/p1B4P/B1P5/5K2 b - - 0 32",
      "moves": [
       "a8c8",
       "c3d4",
       "c8c2"
      ],
      "rating": 1599
     }
    ]
   },
   {
    "id": "rtg",
    "icon": "🔮",
    "name": "Röntgenový útok",
    "theory": "Figúra pôsobí „cez“ inú figúru na tej istej línii — po výmene sa jej sila ukáže.",
    "example": {
     "fen": "2Rr2k1/pp1r1ppp/8/1P6/P4b2/6NP/6K1/3R4 w - - 0 35",
     "moves": [
      "c8d8",
      "d7d8",
      "d1d8"
     ],
     "rating": 911
    },
    "puzzles": [
     {
      "fen": "4r1k1/5ppp/p3Rn2/1p3q2/1P1B1P2/P5Q1/6PP/1R5K b - - 0 25",
      "moves": [
       "f5b1",
       "g3e1",
       "b1e1",
       "e6e1",
       "e8e1"
      ],
      "rating": 1002
     },
     {
      "fen": "r4q1k/pp2pQrp/3p4/8/8/2PB1P2/PPP3P1/2K4R w - - 0 22",
      "moves": [
       "h1h7",
       "g7h7",
       "f7h7"
      ],
      "rating": 1193
     },
     {
      "fen": "R1r3k1/2r2ppp/1p3q2/3p3P/Q1pPn1b1/2P1PN2/1B3PP1/4K2R w K - 4 22",
      "moves": [
       "a4e8",
       "c8e8",
       "a8e8"
      ],
      "rating": 1402
     },
     {
      "fen": "Rr5k/6pp/3pB2r/3Pp1Q1/4Pp2/1q2bPP1/6KP/R1q5 w - - 0 39",
      "moves": [
       "g5d8",
       "b8d8",
       "a8d8"
      ],
      "rating": 1604
     },
     {
      "fen": "6k1/1b3rp1/pbB1Q3/8/3q1P2/1P4P1/P4R1P/2R3K1 b - - 0 40",
      "moves": [
       "d4f2",
       "g1h1",
       "f2f3",
       "c6f3",
       "b7f3"
      ],
      "rating": 1808
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "8/p2b3p/5k2/2PR2p1/8/8/P5K1/8 b - - 4 33",
    "moves": [
     "d7c6",
     "g2f2",
     "c6d5"
    ],
    "rating": 1000
   },
   {
    "fen": "8/3R2pp/2rP1pk1/2b5/8/P6P/1P3P2/1K6 w - - 1 45",
    "moves": [
     "d7c7",
     "c6d6",
     "c7c5"
    ],
    "rating": 1089
   },
   {
    "fen": "r3r1k1/pbp2ppp/1pqb1n2/8/7P/P1NP4/1P1BBPP1/R2Q1KR1 w - - 3 18",
    "moves": [
     "e2f3",
     "c6d7",
     "f3b7"
    ],
    "rating": 1178
   },
   {
    "fen": "8/8/2pQ2K1/8/p3P3/4k1P1/8/2q5 w - - 8 59",
    "moves": [
     "d6f4",
     "e3d4",
     "f4c1"
    ],
    "rating": 1267
   },
   {
    "fen": "4k2r/pp1q1ppp/r3p3/8/QP1P4/8/P4PPP/2R2RK1 w k - 1 20",
    "moves": [
     "c1c8",
     "e8e7",
     "a4d7",
     "e7d7",
     "c8h8"
    ],
    "rating": 1356
   },
   {
    "fen": "1rb1kbnr/p2qpppp/3p4/1ppQ4/6P1/2N1P2P/PP1P1PB1/R1B1K1NR b KQk - 3 9",
    "moves": [
     "c8b7",
     "d5d3",
     "b7g2"
    ],
    "rating": 1444
   },
   {
    "fen": "2r5/5p1k/4p1q1/p1p5/2R5/1P4Q1/P4P2/6K1 w - - 0 30",
    "moves": [
     "c4h4",
     "h7g8",
     "h4g4",
     "g6g4",
     "g3g4"
    ],
    "rating": 1533
   },
   {
    "fen": "5rk1/4Qppp/8/3B4/2b5/1q4P1/5P1P/4R1K1 w - - 0 31",
    "moves": [
     "e7f7",
     "f8f7",
     "e1e8"
    ],
    "rating": 1622
   },
   {
    "fen": "r2qr3/p1p3k1/6pn/2Q1N3/4P3/2N4b/PPP2PP1/R4RK1 b - - 1 18",
    "moves": [
     "d8g5",
     "c5c7",
     "e8e7",
     "c7e7",
     "g5e7"
    ],
    "rating": 1711
   },
   {
    "fen": "r1r1b1k1/3q1ppp/4p3/pp1pP3/3P1N2/2P1P1Q1/6PP/R4RK1 w - - 6 22",
    "moves": [
     "f4h5",
     "f7f5",
     "h5f6",
     "g8h8",
     "f6d7"
    ],
    "rating": 1800
   }
  ]
 },
 {
  "id": "c5",
  "icon": "👁",
  "name": "Odkryté útoky",
  "desc": "Ťahom jednej figúry zaútočia dve.",
  "lessons": [
   {
    "id": "odkryty",
    "icon": "👁",
    "name": "Odkrytý útok",
    "theory": "Keď uhneš figúrou, otvorí sa línia figúre za ňou. Útočia zrazu dve figúry naraz.",
    "example": {
     "fen": "2kr4/B1p5/p6p/3b2p1/P7/7P/5PP1/3R3K b - - 1 27",
     "moves": [
      "d5g2",
      "h1h2",
      "d8d1"
     ],
     "rating": 702
    },
    "puzzles": [
     {
      "fen": "r1bQ1bk1/p5p1/1p2p3/2pp4/3P3P/2P1P3/PP6/R4K1R b - - 0 20",
      "moves": [
       "c8a6",
       "f1e1",
       "a8d8"
      ],
      "rating": 800
     },
     {
      "fen": "r2q2k1/pp3p1p/2p1bp2/2bBr3/8/1QN5/PP3PPP/3R1RK1 w - - 0 15",
      "moves": [
       "d5e6",
       "e5e6",
       "d1d8"
      ],
      "rating": 975
     },
     {
      "fen": "r3kb1r/1p2qppp/p1p5/4n3/Q7/7P/PPP2PP1/RNB1R1K1 b kq - 1 13",
      "moves": [
       "e5f3",
       "g2f3",
       "e7e1"
      ],
      "rating": 1150
     },
     {
      "fen": "r3NQ2/pp3p1p/6p1/7q/3R2bk/1P6/1P4P1/5R1K b - - 0 30",
      "moves": [
       "h4g3",
       "h1g1",
       "h5h2"
      ],
      "rating": 1325
     },
     {
      "fen": "rnb1r1k1/pp2Pp1p/6p1/q3b1B1/2P5/2N5/PPQ2PPP/R3KB1R b KQ - 2 12",
      "moves": [
       "e5c3",
       "c2c3",
       "a5g5"
      ],
      "rating": 1501
     }
    ]
   },
   {
    "id": "odkr_sach",
    "icon": "⚠️",
    "name": "Odkrytý šach",
    "theory": "Ak sa otvorí línia na kráľa, súper musí riešiť šach — a figúra, ktorá uhla, si medzitým vezme, čo chce.",
    "example": {
     "fen": "r3kb1r/pp1q1pp1/2n5/2ppp2n/6P1/2NP2P1/PPP1PRB1/R1BQ2NK b kq - 0 12",
     "moves": [
      "h5g3"
     ],
     "rating": 800
    },
    "puzzles": [
     {
      "fen": "r1b1k2r/1p3pp1/p1n5/3BP3/5P1p/4b1P1/PPR3P1/3Q1R1K b kq - 0 20",
      "moves": [
       "h4g3",
       "d1h5",
       "h8h5"
      ],
      "rating": 899
     },
     {
      "fen": "r4rk1/1p3pp1/p3bR1p/2q1p3/3nP3/P1BB2QP/1PP3PN/R5K1 b - - 0 19",
      "moves": [
       "d4e2",
       "g1f1",
       "e2g3"
      ],
      "rating": 1075
     },
     {
      "fen": "r1b1kb1r/pp1ppppp/8/q2P4/1nNnP3/6B1/PP3PPP/R2QKBNR b KQkq - 2 9",
      "moves": [
       "b4c2"
      ],
      "rating": 1249
     },
     {
      "fen": "r2q1r2/p3b1pk/2p1pn2/1p1b2pB/P1pP4/2P2P1Q/6PP/R1B2RK1 w - - 0 19",
      "moves": [
       "h5f7",
       "f6h5",
       "h3h5"
      ],
      "rating": 1427
     },
     {
      "fen": "r2qr3/1p1b1pk1/p2p2pp/3n1P2/3N4/1PQ5/1P4PP/R3R1K1 w - - 0 28",
      "moves": [
       "d4e6",
       "g7g8",
       "c3g7"
      ],
      "rating": 1600
     }
    ]
   },
   {
    "id": "dvoj_sach",
    "icon": "⚡",
    "name": "Dvojitý šach",
    "theory": "Šach od dvoch figúr naraz sa nedá zablokovať ani zobrať — kráľ musí utiecť. Často to končí matom.",
    "example": {
     "fen": "8/pR6/5ppk/8/2P4p/1P3P1P/P4BP1/4rn1K b - - 1 43",
     "moves": [
      "f1g3",
      "h1h2",
      "e1h1"
     ],
     "rating": 809
    },
    "puzzles": [
     {
      "fen": "r2qkb1r/pp2pppp/n4n2/1N6/Q2P4/8/PP3PPP/R1B1K1NR w KQkq - 1 10",
      "moves": [
       "b5d6"
      ],
      "rating": 890
     },
     {
      "fen": "4rr2/1p2Np1k/p2pbqp1/2p4P/7R/4Q2P/P1P5/3R2K1 w - - 0 32",
      "moves": [
       "h5g6",
       "h7g7",
       "h4h7"
      ],
      "rating": 1125
     },
     {
      "fen": "1k4r1/1p4q1/p2p3r/2p1pNb1/2N1P2p/P1PQ1P1P/1P5P/3R1RK1 b - - 1 32",
      "moves": [
       "g5e3",
       "g1h1",
       "g7g2"
      ],
      "rating": 1351
     },
     {
      "fen": "r3k2r/ppp1qppp/3P1n2/4n3/1P1B4/P4P2/5PPP/RN1QKB1R b KQkq - 0 11",
      "moves": [
       "e5f3"
      ],
      "rating": 1574
     },
     {
      "fen": "r1bk3r/ppq2Bbp/2nNQ1p1/8/8/B6P/PPp2PP1/3RK2R w K - 2 20",
      "moves": [
       "d6b7"
      ],
      "rating": 1804
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "r1b2rk1/ppp3pp/3pqp2/4n3/5B2/2NP1NP1/PPP2Q2/4R1KR b - - 1 15",
    "moves": [
     "e5f3",
     "f2f3",
     "e6e1"
    ],
    "rating": 866
   },
   {
    "fen": "r4r2/pp2npkp/1q2p1p1/3pP3/3n2b1/P4N2/1P1NBPPP/R2Q1RK1 w - - 0 14",
    "moves": [
     "f3d4",
     "b6d4",
     "e2g4"
    ],
    "rating": 970
   },
   {
    "fen": "1k1r3r/ppp2pp1/1b5p/8/3pqBQ1/1P6/P1P2PPP/2R3K1 w - - 0 20",
    "moves": [
     "f4c7",
     "b6c7",
     "g4e4"
    ],
    "rating": 1074
   },
   {
    "fen": "r5k1/4RRbr/p2B2p1/1ppN3p/4P3/3n4/PP4PP/6K1 b - - 3 23",
    "moves": [
     "g7d4",
     "g1f1",
     "h7f7"
    ],
    "rating": 1177
   },
   {
    "fen": "2r5/2q1kppp/p1rb1n2/1p1p4/8/1Q2B2P/PP3PP1/3RR1K1 w - - 0 23",
    "moves": [
     "e3b6",
     "e7f8",
     "b6c7"
    ],
    "rating": 1282
   },
   {
    "fen": "rnbq1rk1/1p2bppp/p2p1n2/3Bp1B1/4P3/2N2N2/PPP2PPP/R2QK2R b KQ - 5 9",
    "moves": [
     "f6d5",
     "c3d5",
     "e7g5"
    ],
    "rating": 1385
   },
   {
    "fen": "6r1/p4k1p/1p6/4pP2/1bB5/2N4P/PPP2Pb1/R5K1 b - - 1 24",
    "moves": [
     "g2d5",
     "g1h2",
     "d5c4"
    ],
    "rating": 1489
   },
   {
    "fen": "r2q1r2/pb3p1k/1p1p2p1/2p3PP/3n1p2/2P1P3/PP1N1P1R/R2QK3 w Q - 0 17",
    "moves": [
     "h5g6",
     "h7g7",
     "h2h7",
     "g7g6",
     "d1h5"
    ],
    "rating": 1592
   },
   {
    "fen": "4r1k1/1bq1bRpr/1p2Q3/1p1nP3/3Pp3/2P4P/PP6/R1B3K1 w - - 1 26",
    "moves": [
     "f7e7",
     "g8h8",
     "e7e8"
    ],
    "rating": 1695
   },
   {
    "fen": "r2r2k1/pp2bp2/2pqp1pQ/4R3/6n1/1P6/PBPP1PPP/R5K1 w - - 2 19",
    "moves": [
     "h6h8",
     "g8h8",
     "e5h5",
     "h8g8",
     "h5h8"
    ],
    "rating": 1793
   }
  ]
 },
 {
  "id": "c6",
  "icon": "👑",
  "name": "Matové vzory",
  "desc": "Slávne maty, ktoré sa opakujú v tisíckach partií.",
  "lessons": [
   {
    "id": "duseny",
    "icon": "🐴",
    "name": "Dusený mat",
    "theory": "Kráľa obkľúčia vlastné figúry a jazdec dá mat. Často mu predchádza obeť dámy.",
    "example": {
     "fen": "8/5ppk/2Q3bp/8/P2P4/5P1n/6PP/6RK b - - 0 32",
     "moves": [
      "h3f2"
     ],
     "rating": 613
    },
    "puzzles": [
     {
      "fen": "rq4rk/pb1p2pp/1p1N3N/8/8/P7/1P3PPP/2R2RK1 w - - 0 24",
      "moves": [
       "h6f7"
      ],
      "rating": 700
     },
     {
      "fen": "r1bqkb1r/1p1pnppp/p1n1p3/2p1P3/4N3/5NP1/PPPP1PBP/R1BQK2R w KQkq - 4 8",
      "moves": [
       "e4d6"
      ],
      "rating": 951
     },
     {
      "fen": "r5nr/p3bkp1/2pp4/q3p1Pp/1n2PP1P/2N1B3/1PPQ3N/2KR1R2 b - - 0 21",
      "moves": [
       "a5a1",
       "c3b1",
       "b4a2"
      ],
      "rating": 1201
     },
     {
      "fen": "r4rk1/ppqn1Npp/2p1Q3/2P3B1/2P5/3p4/P4PPP/R4K2 w - - 6 24",
      "moves": [
       "f7h6",
       "g8h8",
       "e6g8",
       "f8g8",
       "h6f7"
      ],
      "rating": 1466
     },
     {
      "fen": "rn1q1rnk/1bppb1pp/1p2p3/p3Np1Q/3P4/1P1BP3/PBPN1PPP/R4RK1 w - - 0 11",
      "moves": [
       "e5g6"
      ],
      "rating": 1698
     }
    ]
   },
   {
    "id": "anastazia",
    "icon": "🌹",
    "name": "Anastasiin mat",
    "theory": "Jazdec zatvorí únikové políčka a veža alebo dáma dá mat na okraji šachovnice.",
    "example": {
     "fen": "8/2r1N1pk/4p3/R7/1rb5/8/5PP1/5RK1 w - - 4 38",
     "moves": [
      "a5h5"
     ],
     "rating": 610
    },
    "puzzles": [
     {
      "fen": "2b2r2/p3Nppk/p3p3/8/3Pp3/2P1P1P1/qr3PP1/1R1QK3 w - - 0 18",
      "moves": [
       "d1h5"
      ],
      "rating": 695
     },
     {
      "fen": "5r2/6k1/R2pB1p1/1P1P4/1Pn5/6P1/6KP/8 b - - 0 38",
      "moves": [
       "c4e3",
       "g2h3",
       "f8h8"
      ],
      "rating": 951
     },
     {
      "fen": "5r1k/4Nppn/6p1/8/4R2Q/p1q2P2/r5PP/6RK w - - 0 36",
      "moves": [
       "h4h7",
       "h8h7",
       "e4h4"
      ],
      "rating": 1201
     },
     {
      "fen": "r4rk1/p1p2ppp/3p4/2pN4/2n5/6RQ/PqP2PPP/R5K1 w - - 0 19",
      "moves": [
       "d5e7",
       "g8h8",
       "h3h7",
       "h8h7",
       "g3h3"
      ],
      "rating": 1445
     },
     {
      "fen": "r7/p7/bp2NQpk/2p5/3p4/3P4/PPP1K2P/2q5 w - - 1 40",
      "moves": [
       "f6h4"
      ],
      "rating": 1697
     }
    ]
   },
   {
    "id": "arabsky",
    "icon": "🏜",
    "name": "Arabský mat",
    "theory": "Najstarší známy mat: veža a jazdec spolu zamknú kráľa v rohu.",
    "example": {
     "fen": "6rk/1bq1rp2/p3pN1p/1p2P3/3N2R1/2P5/PP4nP/R5K1 w - - 0 27",
     "moves": [
      "g4g8"
     ],
     "rating": 513
    },
    "puzzles": [
     {
      "fen": "8/P6p/2k1pp1r/3p4/3P4/2P2nP1/5P1P/1R3B1K b - - 0 38",
      "moves": [
       "h6h2"
      ],
      "rating": 591
     },
     {
      "fen": "r6k/1R5r/p3pNp1/3pP3/8/2qp1P2/P1b3PP/2R4K w - - 0 30",
      "moves": [
       "b7h7"
      ],
      "rating": 851
     },
     {
      "fen": "7k/5Rr1/5N1p/4pK2/2PpPn2/P7/7p/8 w - - 6 44",
      "moves": [
       "f7f8",
       "g7g8",
       "f8g8"
      ],
      "rating": 1095
     },
     {
      "fen": "r7/5p1p/p3pk2/1p2R3/7N/P4n2/1PB2PrP/3R3K b - - 0 26",
      "moves": [
       "g2h2"
      ],
      "rating": 1329
     },
     {
      "fen": "1r6/p4k2/4Np1p/P4P2/4N3/5K1P/2r3P1/1q1R4 w - - 0 43",
      "moves": [
       "d1d7",
       "f7g8",
       "e4f6",
       "g8h8",
       "d7h7"
      ],
      "rating": 1588
     }
    ]
   },
   {
    "id": "boden",
    "icon": "✂️",
    "name": "Bodenov mat",
    "theory": "Dva strelci na krížiacich sa diagonálach — kráľ uväznený medzi nimi.",
    "example": {
     "fen": "r2qr1kb/pbpnn2p/1p1pp1pB/8/2B1P3/P1NP4/1PPQ1PPP/R4RK1 w - - 0 13",
     "moves": [
      "c4e6"
     ],
     "rating": 604
    },
    "puzzles": [
     {
      "fen": "rnbqkbnr/ppppp2p/8/5p2/8/8/PPPPBPPP/RNBQK1NR w KQkq - 0 4",
      "moves": [
       "e2h5"
      ],
      "rating": 606
     },
     {
      "fen": "2krn2r/p2p1ppp/1pnBp3/2P5/3P4/P3PP2/5P1P/R3KB1R w KQ - 1 15",
      "moves": [
       "f1a6"
      ],
      "rating": 866
     },
     {
      "fen": "r1kr4/pp1nbppp/2p1p3/8/R2P1B2/1P1B1P2/1P3PPP/2R3K1 w - - 6 16",
      "moves": [
       "c1c6",
       "b7c6",
       "d3a6"
      ],
      "rating": 1102
     },
     {
      "fen": "2kr4/pp1n1pp1/2p1pnp1/7q/3P1B2/2P2QP1/PP3P2/R3KB2 w Q - 5 16",
      "moves": [
       "f3c6",
       "b7c6",
       "f1a6"
      ],
      "rating": 1371
     },
     {
      "fen": "4r3/2p2kb1/p4q1p/1p1P4/4P3/2P2bN1/PP3P2/R3KQ1R b KQ - 1 22",
      "moves": [
       "f6c3",
       "b2c3",
       "g7c3"
      ],
      "rating": 1752
     }
    ]
   },
   {
    "id": "epolety",
    "icon": "🎖",
    "name": "Epoletový mat",
    "theory": "Kráľovi z oboch strán prekážajú vlastné veže ako „epolety“ na pleciach — dáma dá mat spredu.",
    "example": {
     "fen": "8/4R3/8/8/2b2p1p/5PkP/3b2P1/6K1 w - - 0 47",
     "moves": [
      "e7g7"
     ],
     "rating": 514
    },
    "puzzles": [
     {
      "fen": "4rr2/4pk1p/p4p1B/1p3P2/1P6/6R1/6PK/8 w - - 1 34",
      "moves": [
       "g3g7"
      ],
      "rating": 603
     },
     {
      "fen": "8/pp1rnp1p/4k3/3Np1p1/2P5/P7/1P4PP/1K3R2 w - - 0 27",
      "moves": [
       "f1f6"
      ],
      "rating": 850
     },
     {
      "fen": "r1b1r1k1/1p3ppp/p1p5/3p3q/2P2Pn1/1PNBP1K1/PBQ3P1/R6R b - - 2 17",
      "moves": [
       "e8e3"
      ],
      "rating": 1100
     },
     {
      "fen": "4r1rk/pp1b4/2p2pPq/3p4/1P1P3R/P2BP2P/6P1/6K1 w - - 0 42",
      "moves": [
       "h4h6",
       "h8g7",
       "h6h7",
       "g7f8",
       "h7f7"
      ],
      "rating": 1348
     },
     {
      "fen": "5n2/Q1pq2p1/2k1p3/2PpP1r1/3P3p/2P4P/P1b3P1/6K1 w - - 0 27",
      "moves": [
       "a7a6"
      ],
      "rating": 1600
     }
    ]
   },
   {
    "id": "opera",
    "icon": "🎭",
    "name": "Operný mat",
    "theory": "Veža dá mat na poslednom rade a strelec kryje jej políčko. Pomenovaný podľa Morphyho partie v opere.",
    "example": {
     "fen": "4k2r/5pp1/p3b3/2b1PpB1/8/8/PP3P1P/3R2K1 w k - 2 24",
     "moves": [
      "d1d8"
     ],
     "rating": 503
    },
    "puzzles": [
     {
      "fen": "6k1/4pr1p/1R1p2pB/r1pP3n/2P5/5B2/5PPP/6K1 w - - 0 25",
      "moves": [
       "b6b8",
       "f7f8",
       "b8f8"
      ],
      "rating": 601
     },
     {
      "fen": "3r2k1/1b4pp/p4p2/1pB1nP2/4r3/2P4P/P5P1/3R3K w - - 0 29",
      "moves": [
       "d1d8",
       "g8f7",
       "d8f8"
      ],
      "rating": 850
     },
     {
      "fen": "5bk1/p2P3p/2p3p1/6B1/K2pP3/P1r5/4B1PP/4R3 b - - 0 28",
      "moves": [
       "c3a3"
      ],
      "rating": 1099
     },
     {
      "fen": "2r2rk1/2qnppb1/p2p2p1/3Q4/1p5R/1P6/PBP1PPB1/2K4R w - - 1 23",
      "moves": [
       "h4h8",
       "g7h8",
       "h1h8"
      ],
      "rating": 1351
     },
     {
      "fen": "r2qr1k1/1p3p2/2p1pBpP/p7/3P4/5N2/PPP2P2/K5R1 w - - 1 26",
      "moves": [
       "h6h7",
       "g8h7",
       "g1h1",
       "h7g8",
       "h1h8"
      ],
      "rating": 1600
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "r4r2/1pp1Nppk/3p4/p3n3/4P3/1PPP2P1/1P1K2P1/3R4 w - - 0 23",
    "moves": [
     "d1h1"
    ],
    "rating": 633
   },
   {
    "fen": "6k1/4R1p1/7p/7P/4n1PK/8/1P3r1N/8 b - - 5 44",
    "moves": [
     "f2h2"
    ],
    "rating": 752
   },
   {
    "fen": "3R4/p1r2kp1/4p3/4Pb1p/1B5r/3p1p2/8/4K1R1 w - - 0 43",
    "moves": [
     "d8f8"
    ],
    "rating": 870
   },
   {
    "fen": "5rk1/pp6/2p3pp/4b3/2b1P1B1/2N5/PPPR2PP/4B1K1 b - - 1 28",
    "moves": [
     "f8f1"
    ],
    "rating": 989
   },
   {
    "fen": "r1bqkb1r/pp1nppp1/2p5/6p1/4N3/8/PPP1QPPP/R3KBNR w KQkq - 0 9",
    "moves": [
     "e4d6"
    ],
    "rating": 1108
   },
   {
    "fen": "5k2/4R3/1pB2K2/7p/7r/5p2/8/8 w - - 0 48",
    "moves": [
     "e7e8"
    ],
    "rating": 1226
   },
   {
    "fen": "2kr2r1/Qpp2p2/p2p3p/3P2q1/P1P5/1B1n4/1P2R1bP/5RK1 w - - 0 26",
    "moves": [
     "a7a8",
     "c8d7",
     "f1f7",
     "g5e7",
     "e2e7"
    ],
    "rating": 1344
   },
   {
    "fen": "7r/R7/1p2pkP1/1P1n1r2/3q4/6Q1/1P3R2/6K1 w - - 1 29",
    "moves": [
     "a7f7"
    ],
    "rating": 1463
   },
   {
    "fen": "5rk1/2p2q2/1p1p2p1/p2P4/2PR4/P1B2r1Q/KP5P/8 w - - 3 29",
    "moves": [
     "h3h8",
     "g8h8",
     "d4h4",
     "h8g8",
     "h4h8"
    ],
    "rating": 1580
   },
   {
    "fen": "1rb4r/pp1nN1pk/1b1pNn1p/5P2/3pP3/2P2R2/PP4PP/R1B3K1 w - - 0 19",
    "moves": [
     "e6g5",
     "h6g5",
     "f3h3",
     "f6h5",
     "h3h5"
    ],
    "rating": 1695
   }
  ]
 },
 {
  "id": "c7",
  "icon": "🧠",
  "name": "Pokročilá taktika",
  "desc": "Ťahy, ktoré by ťa nenapadli na prvý pohľad.",
  "lessons": [
   {
    "id": "odvedenie",
    "icon": "↩",
    "name": "Odvedenie",
    "theory": "Obranca má dôležitú úlohu. Prinúť ho odísť — a jeho úloha zostane nesplnená.",
    "example": {
     "fen": "4Rbk1/p1p2pp1/1p5p/1bp5/4NK1P/1P3PR1/P3r1r1/8 w - - 0 31",
     "moves": [
      "e4f6",
      "g8h8",
      "e8f8"
     ],
     "rating": 1000
    },
    "puzzles": [
     {
      "fen": "8/1p2npk1/2q3p1/pR4Pp/P1B4P/1P3Q2/5PK1/4r3 b - - 2 32",
      "moves": [
       "e1g1",
       "g2g1",
       "c6f3"
      ],
      "rating": 1100
     },
     {
      "fen": "1r6/2k1rp1p/Q1pb1p2/3p1P2/8/P1p4P/5PP1/1R4K1 w - - 1 30",
      "moves": [
       "a6a7",
       "c7d8",
       "b1b8"
      ],
      "rating": 1275
     },
     {
      "fen": "8/2r4R/1k1p4/2pB4/Pp2P3/1P2P1r1/6P1/6K1 w - - 3 49",
      "moves": [
       "a4a5",
       "b6a5",
       "h7c7"
      ],
      "rating": 1450
     },
     {
      "fen": "1b6/pP2r3/5qpk/5pN1/5P1p/1Q4P1/PP3P1P/4RK2 b - - 1 35",
      "moves": [
       "f6a6",
       "f1g2",
       "e7e1"
      ],
      "rating": 1625
     },
     {
      "fen": "5r2/6kp/p2q2p1/1p1P4/P1pP4/2P3P1/BP1Q1n1P/5RK1 b - - 3 25",
      "moves": [
       "f2h3",
       "g1g2",
       "d6d5",
       "g2h3",
       "f8f1"
      ],
      "rating": 1800
     }
    ]
   },
   {
    "id": "pritiahnutie",
    "icon": "🧲",
    "name": "Pritiahnutie",
    "theory": "Obeťou pritiahneš súperovu figúru (často kráľa) na zlé políčko, kde ju čaká útok.",
    "example": {
     "fen": "5r1k/2p5/p3p3/1p1pN2p/3P1q2/2P2Q1P/PP1K1P2/8 w - - 0 36",
     "moves": [
      "f3f4",
      "f8f4",
      "e5g6",
      "h8g7",
      "g6f4"
     ],
     "rating": 1003
    },
    "puzzles": [
     {
      "fen": "2bq1k1r/1ppp2p1/6p1/p1bN3p/2P4r/5B2/PPQB2PP/R3R2K b - - 5 18",
      "moves": [
       "h4h2",
       "h1h2",
       "d8h4"
      ],
      "rating": 1101
     },
     {
      "fen": "r1bqr2k/5Qpp/2p5/p7/2B1n3/PN4P1/1PP2pP1/R4K1R w - - 1 21",
      "moves": [
       "h1h7",
       "h8h7",
       "f7h5"
      ],
      "rating": 1276
     },
     {
      "fen": "2k3r1/pp1q3p/2n2p2/2p1pn2/2Np3P/3P1Q2/PPPB3P/R6K w - - 2 22",
      "moves": [
       "f3f5",
       "d7f5",
       "c4d6",
       "c8d7",
       "d6f5"
      ],
      "rating": 1450
     },
     {
      "fen": "r1bq1r1k/ppp3p1/3p1b1p/5P2/5PPn/1BN1Q2P/PPPB4/3RR1K1 b - - 0 17",
      "moves": [
       "f6d4",
       "e3d4",
       "h4f3",
       "g1g2",
       "f3d4"
      ],
      "rating": 1625
     },
     {
      "fen": "1qb2rk1/r3b1pp/p3p3/4p3/4P1Q1/1B4P1/PP3P1P/2RR2K1 w - - 0 22",
      "moves": [
       "c1c8",
       "f8c8",
       "b3e6",
       "g8h8",
       "e6c8"
      ],
      "rating": 1800
     }
    ]
   },
   {
    "id": "uvolnenie",
    "icon": "🧹",
    "name": "Uvoľnenie línie",
    "theory": "Vlastná figúra prekáža. Uhni ňou so silným ťahom a uvoľni cestu ďalšej.",
    "example": {
     "fen": "r5rk/ppp1Qp1p/3P4/1P2R3/P2q1P2/7P/3P2PK/8 w - - 6 34",
     "moves": [
      "e7f6",
      "g8g7",
      "e5e8",
      "a8e8",
      "f6d4"
     ],
     "rating": 1100
    },
    "puzzles": [
     {
      "fen": "2r2rk1/5pp1/pp2p3/3b2p1/1P1P4/P2BR3/2R2PPP/6K1 b - - 3 22",
      "moves": [
       "c8c2",
       "d3c2",
       "f8c8"
      ],
      "rating": 1197
     },
     {
      "fen": "8/5R1p/4P1p1/8/4kPK1/1r1p4/6PP/8 b - - 0 41",
      "moves": [
       "d3d2",
       "f7d7",
       "b3d3",
       "d7d3",
       "e4d3"
      ],
      "rating": 1372
     },
     {
      "fen": "5rk1/p5r1/3R3Q/1p5p/8/2P5/PP3qPP/6RK b - - 4 27",
      "moves": [
       "f2g2",
       "g1g2",
       "f8f1",
       "g2g1",
       "f1g1"
      ],
      "rating": 1552
     },
     {
      "fen": "r5k1/5p1p/4pnpb/8/1BQP4/2R2N1P/q4PP1/6K1 w - - 0 31",
      "moves": [
       "c4a2",
       "a8a2",
       "c3c8"
      ],
      "rating": 1725
     },
     {
      "fen": "r2R4/1b3pkp/pp2p1pq/4P3/2BN4/P7/5PPP/3R2K1 w - - 2 22",
      "moves": [
       "d4e6",
       "f7e6",
       "d1d7"
      ],
      "rating": 1900
     }
    ]
   },
   {
    "id": "prerusenie",
    "icon": "🚧",
    "name": "Prerušenie",
    "theory": "Postav figúru medzi súperovho obrancu a to, čo bráni. Spojenie sa preruší.",
    "example": {
     "fen": "6r1/8/p1p1k3/P1B3Rr/1P2pp1P/2P5/7K/6R1 b - - 0 44",
     "moves": [
      "h5h4",
      "h2g2",
      "g8g5"
     ],
     "rating": 1111
    },
    "puzzles": [
     {
      "fen": "4r2k/p7/3p1pRb/1p1N1n2/3P1P1P/4BK2/PPr5/6R1 b - - 1 27",
      "moves": [
       "f5h4",
       "f3g4",
       "h4g6"
      ],
      "rating": 1196
     },
     {
      "fen": "1r4k1/p1p2ppp/2P1p3/3pP3/1B3P2/P3q1bP/2Q3P1/5R1K w - - 2 25",
      "moves": [
       "f1f3",
       "e3d4",
       "f3g3"
      ],
      "rating": 1372
     },
     {
      "fen": "2r2nk1/5pb1/p2qb1p1/3p1pP1/1RpP1N2/5B2/P2QN1K1/2R5 b - - 4 37",
      "moves": [
       "c4c3",
       "c1c3",
       "d6b4"
      ],
      "rating": 1547
     },
     {
      "fen": "3r3r/1p3pkp/p1p3p1/3p2QP/4P1P1/1P1K1P2/2PR4/6q1 w - - 0 26",
      "moves": [
       "h5h6",
       "g7g8",
       "g5d8"
      ],
      "rating": 1728
     },
     {
      "fen": "3Rr1k1/pp2qp1p/1np2bp1/8/4P3/1PN2NP1/P1P1QP1P/2KR4 b - - 0 19",
      "moves": [
       "e7a3",
       "c1d2",
       "e8d8",
       "d2e1",
       "f6c3"
      ],
      "rating": 1900
     }
    ]
   },
   {
    "id": "medzitah",
    "icon": "⏸",
    "name": "Medziťah",
    "theory": "Predtým, než urobíš očakávaný ťah (napr. vzatie späť), vlož silnejší — šach alebo hrozbu.",
    "example": {
     "fen": "3rr1k1/pppb1ppp/8/8/4P2N/2B4P/PPP2PP1/R4KR1 b - - 0 19",
     "moves": [
      "d7b5",
      "f1e1",
      "e8e4"
     ],
     "rating": 1203
    },
    "puzzles": [
     {
      "fen": "5rk1/pp3pp1/4p1N1/7q/6QP/1P1p2P1/P1r1p2K/4R3 w - - 0 31",
      "moves": [
       "g6e7",
       "g8h7",
       "g4h5"
      ],
      "rating": 1301
     },
     {
      "fen": "4r2k/p4p2/5qpp/8/8/2r5/P1PQ1PPP/4R1K1 w - - 0 27",
      "moves": [
       "d2h6",
       "h8g8",
       "e1e8"
      ],
      "rating": 1472
     },
     {
      "fen": "5rk1/pp3ppp/1qp5/8/2PQP3/P4P2/1P4PP/3R2K1 b - - 0 30",
      "moves": [
       "f8d8",
       "d4b6",
       "d8d1",
       "g1f2",
       "a7b6"
      ],
      "rating": 1653
     },
     {
      "fen": "1k5r/p7/1pQP4/2p1Pn2/8/1N4Pq/PP6/3RR1K1 b - - 0 29",
      "moves": [
       "h3h2",
       "g1f1",
       "f5g3"
      ],
      "rating": 1828
     },
     {
      "fen": "5b1r/2pk1B1p/Q5p1/1p2q3/3nb3/2N5/PPP2PPP/R4RK1 b - - 0 18",
      "moves": [
       "d4f3",
       "g2f3",
       "e5g5",
       "g1h1",
       "e4f3"
      ],
      "rating": 2001
     }
    ]
   },
   {
    "id": "tichy",
    "icon": "🤫",
    "name": "Tichý ťah",
    "theory": "Ani šach, ani vzatie — a predsa víťazný. Tichý ťah pripraví neodvratnú hrozbu.",
    "example": {
     "fen": "1r6/3r2k1/3p1pp1/p1pPp3/2P1P2R/2K2P2/P7/R7 w - - 0 35",
     "moves": [
      "a1h1",
      "f6f5",
      "h4h7",
      "g7f6",
      "h7d7"
     ],
     "rating": 1202
    },
    "puzzles": [
     {
      "fen": "8/7r/3k2K1/8/6P1/8/1p1p1P2/1R6 w - - 0 51",
      "moves": [
       "g6h7",
       "d6c5",
       "g4g5",
       "c5c4",
       "g5g6"
      ],
      "rating": 1304
     },
     {
      "fen": "k4b2/pp3P2/8/n5p1/3p3p/1P3B1P/P2r2P1/5R1K w - - 1 44",
      "moves": [
       "f1e1",
       "a8b8",
       "e1e8",
       "b8c7",
       "e8f8"
      ],
      "rating": 1478
     },
     {
      "fen": "6k1/5rp1/4NnQp/1q1p1p2/pp1P4/3b1P2/PP1B2PP/K3R3 b - - 1 31",
      "moves": [
       "f5f4",
       "g6f7",
       "g8f7"
      ],
      "rating": 1650
     },
     {
      "fen": "3r2k1/6pp/p2p4/3p4/3P4/1R2PPQ1/P2q2PP/5K2 b - - 4 27",
      "moves": [
       "d8c8",
       "g3e1",
       "c8c1",
       "e1c1",
       "d2c1"
      ],
      "rating": 1826
     },
     {
      "fen": "8/6pp/5p2/R1P2k2/4pP2/4K1P1/7r/8 w - - 0 39",
      "moves": [
       "c5c6",
       "f5e6",
       "a5c5",
       "e6d6",
       "c6c7"
      ],
      "rating": 1998
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "3r2k1/pp4bR/2p3p1/4p1N1/4P3/P1N5/1PP3n1/2K5 w - - 0 23",
    "moves": [
     "h7g7",
     "g8g7",
     "g5e6",
     "g7h6",
     "e6d8"
    ],
    "rating": 1200
   },
   {
    "fen": "2r3k1/pp2Q1p1/3b1p1p/3p4/B2P2b1/2P2RPP/P7/2R4K b - - 0 28",
    "moves": [
     "g4f3",
     "h1g1",
     "d6e7"
    ],
    "rating": 1289
   },
   {
    "fen": "6k1/1pp5/3p3Q/3Pp3/1PP1P1P1/2N4K/3B1qNP/7r b - - 4 35",
    "moves": [
     "f2f3",
     "h3h4",
     "h1h2",
     "h4g5",
     "h2h6"
    ],
    "rating": 1378
   },
   {
    "fen": "8/1p3rp1/p1p2k2/3pR1p1/3r2P1/1P1R1PKP/1P6/8 w - - 0 38",
    "moves": [
     "e5f5",
     "f6g6",
     "d3d4"
    ],
    "rating": 1467
   },
   {
    "fen": "r2q1rk1/1b3ppp/p3p3/1pbnP3/8/3B1N2/PP3PPP/R1BQ1RK1 w - - 2 15",
    "moves": [
     "d3h7",
     "g8h7",
     "f3g5",
     "d8g5",
     "c1g5"
    ],
    "rating": 1556
   },
   {
    "fen": "5rk1/pb2qNbp/1p2Q1p1/7n/1Pr2P2/2P5/P5PP/2B2RK1 w - - 0 26",
    "moves": [
     "f7h6",
     "g8h8",
     "e6e7"
    ],
    "rating": 1644
   },
   {
    "fen": "1K6/3R4/kp2n2p/p7/8/8/P6r/8 w - - 10 49",
    "moves": [
     "a2a4",
     "e6c7",
     "d7c7",
     "b6b5",
     "c7c6"
    ],
    "rating": 1733
   },
   {
    "fen": "3r3k/q5p1/2R1Qp1p/2b1p3/P7/1P4BP/5PP1/6K1 b - - 0 29",
    "moves": [
     "c5f2",
     "g3f2",
     "d8d1",
     "g1h2",
     "a7f2"
    ],
    "rating": 1822
   },
   {
    "fen": "rn3rk1/pQ3pp1/5q1p/2b5/4N3/P5Pb/BPP2P2/R1B1R1K1 b - - 2 20",
    "moves": [
     "f6f3",
     "e4c5",
     "b8c6",
     "a2d5",
     "f3d5"
    ],
    "rating": 1911
   },
   {
    "fen": "r4rk1/1b3pp1/p3pn1p/1p6/3P2N1/1BP1q1R1/P4PPP/5RK1 w - - 0 21",
    "moves": [
     "g4f6",
     "g8h8",
     "f2e3"
    ],
    "rating": 2002
   }
  ]
 },
 {
  "id": "c8",
  "icon": "💥",
  "name": "Kombinácie",
  "desc": "Viac ťahov dopredu: obete a útok na kráľa.",
  "lessons": [
   {
    "id": "mat2a",
    "icon": "💀",
    "name": "Mat v 2",
    "theory": "Prvý ťah pripraví mat — často šachom, ktorý kráľa vyženie na zlé políčko. Počítaj všetky odpovede súpera.",
    "example": {
     "fen": "3r2k1/1p1q3p/1P4p1/4b3/4Q3/4B2P/5PP1/1R4K1 b - - 4 35",
     "moves": [
      "d7d1",
      "b1d1",
      "d8d1"
     ],
     "rating": 700
    },
    "puzzles": [
     {
      "fen": "2r2k2/pp3bp1/5P2/q2p4/6Q1/1P6/P1P2RPP/4R2K b - - 0 33",
      "moves": [
       "a5e1",
       "f2f1",
       "e1f1"
      ],
      "rating": 800
     },
     {
      "fen": "6k1/7R/1p2p2Q/p2p2p1/1b1q2P1/5PN1/2r2BK1/8 b - - 3 42",
      "moves": [
       "d4f2",
       "g2h3",
       "f2g2"
      ],
      "rating": 925
     },
     {
      "fen": "3r4/1NR1p3/4kp2/6p1/8/6B1/4nPPK/8 b - - 20 42",
      "moves": [
       "d8h8",
       "g3h4",
       "h8h4"
      ],
      "rating": 1050
     },
     {
      "fen": "r4rk1/1q3pbp/p3pnp1/2p1p1N1/4N2Q/3PB3/PP3PPP/n4RK1 w - - 0 21",
      "moves": [
       "e4f6",
       "g7f6",
       "h4h7"
      ],
      "rating": 1175
     },
     {
      "fen": "2R5/p2r1kpp/1p2p3/3pPp2/3Pn3/BP2P3/P2qQ1PP/6K1 w - - 4 25",
      "moves": [
       "e2h5",
       "g7g6",
       "h5h7"
      ],
      "rating": 1300
     }
    ]
   },
   {
    "id": "mat2b",
    "icon": "☠️",
    "name": "Mat v 2 — ťažší",
    "theory": "Niekedy je prvý ťah tichý alebo obeť. Hľadaj ťahy, ktoré súperovi vezmú posledné úniky.",
    "example": {
     "fen": "r2qkbnr/ppp3pp/3p4/4N3/2BnPP2/2NP3P/PPP2P2/R1BbK2R w KQkq - 0 10",
     "moves": [
      "c4f7",
      "e8e7",
      "c3d5"
     ],
     "rating": 1200
    },
    "puzzles": [
     {
      "fen": "5r2/5p2/1R4p1/p3pk1p/PbB2P2/5PK1/8/8 w - - 0 42",
      "moves": [
       "c4d3",
       "e5e4",
       "f3e4"
      ],
      "rating": 1300
     },
     {
      "fen": "1k4r1/p3qp2/PP2p3/1Q1pPp1p/8/2P5/5PrP/R1B1R2K b - - 0 25",
      "moves": [
       "g2h2",
       "h1h2",
       "e7h4"
      ],
      "rating": 1425
     },
     {
      "fen": "2k3r1/2p1b3/p1N1p3/2P2pq1/1Q1P4/1P4rp/P1R2RP1/6K1 w - - 0 28",
      "moves": [
       "b4b8",
       "c8d7",
       "c6e5"
      ],
      "rating": 1550
     },
     {
      "fen": "1k6/1q4pp/p1RpB3/b2Pp1P1/7P/P2PQr2/KP6/5rB1 w - - 7 35",
      "moves": [
       "c6c8",
       "b7c8",
       "e3a7"
      ],
      "rating": 1675
     },
     {
      "fen": "6k1/5p1p/4p1p1/8/2q5/RRNrbP2/1Q4PP/7K b - - 2 31",
      "moves": [
       "d3d1",
       "c3d1",
       "c4f1"
      ],
      "rating": 1800
     }
    ]
   },
   {
    "id": "mat3",
    "icon": "🔥",
    "name": "Mat v 3",
    "theory": "Tri ťahy dopredu. Väčšinou sú to samé šachy — vynútené ťahy sa počítajú najľahšie.",
    "example": {
     "fen": "3r2k1/1p3ppp/1q6/p2Q4/P7/1P2b1P1/6KP/5R2 w - - 1 27",
     "moves": [
      "d5f7",
      "g8h8",
      "f7f8",
      "d8f8",
      "f1f8"
     ],
     "rating": 1000
    },
    "puzzles": [
     {
      "fen": "r1b1r1k1/ppp2ppp/8/3p4/8/2PP1Q2/PP2q1PP/R4RK1 w - - 0 15",
      "moves": [
       "f3f7",
       "g8h8",
       "f7f8",
       "e8f8",
       "f1f8"
      ],
      "rating": 1100
     },
     {
      "fen": "4rrk1/ppp2Npp/4Q3/2q5/3p4/8/PPP2PPP/1K1R4 w - - 5 22",
      "moves": [
       "f7h6",
       "g8h8",
       "e6g8",
       "f8g8",
       "h6f7"
      ],
      "rating": 1275
     },
     {
      "fen": "3r1rk1/1b4p1/p3p1Qp/1p2P3/2pq4/P1R5/1P3PPP/1B3RK1 b - - 0 22",
      "moves": [
       "d4f2",
       "f1f2",
       "d8d1",
       "f2f1",
       "d1f1"
      ],
      "rating": 1450
     },
     {
      "fen": "r4rk1/ppp2pp1/2n1q1P1/2b1p3/4P3/P2P4/1PP2PP1/R2QK2R w KQ - 0 15",
      "moves": [
       "h1h8",
       "g8h8",
       "d1h5",
       "h8g8",
       "h5h7"
      ],
      "rating": 1624
     },
     {
      "fen": "4r3/2k5/2Np4/2nP1Q2/pp6/1P3P2/P1P1q3/1K5R b - - 2 29",
      "moves": [
       "e2e1",
       "h1e1",
       "e8e1",
       "b1b2",
       "a4a3"
      ],
      "rating": 1799
     }
    ]
   },
   {
    "id": "obet",
    "icon": "💎",
    "name": "Obeť",
    "theory": "Daruj materiál, aby si získal viac — mat, väčší materiál alebo rozhodujúci útok.",
    "example": {
     "fen": "r1b2rk1/pp3pb1/1np3N1/3p2qp/8/3Q4/PP3PPP/RB3RK1 w - - 0 24",
     "moves": [
      "g6e7",
      "g5e7",
      "d3h7"
     ],
     "rating": 900
    },
    "puzzles": [
     {
      "fen": "8/7r/2Q5/k2Pp3/4P3/4q2P/P5P1/6RK b - - 0 43",
      "moves": [
       "h7h3",
       "g2h3",
       "e3h3"
      ],
      "rating": 1000
     },
     {
      "fen": "4r1k1/pp3ppp/8/2P5/qbQP4/6rP/1B2p1P1/2R2R1K w - - 0 28",
      "moves": [
       "c4f7",
       "g8h8",
       "f7f8",
       "e8f8",
       "f1f8"
      ],
      "rating": 1175
     },
     {
      "fen": "2k5/1p1n3r/1P1R4/3P4/8/4p1K1/5r2/R7 w - - 10 51",
      "moves": [
       "a1a8",
       "d7b8",
       "a8b8",
       "c8b8",
       "d6d8"
      ],
      "rating": 1350
     },
     {
      "fen": "6r1/pp2bk2/4bp1p/2p5/5p2/2P2N2/PPB2P1P/1K2R3 w - - 0 29",
      "moves": [
       "e1e6",
       "f7e6",
       "c2b3",
       "c5c4",
       "b3c4"
      ],
      "rating": 1525
     },
     {
      "fen": "4k2r/prp1bpp1/1qN1pnp1/8/5B2/P2Q4/1PP2PPP/2KR3R w k - 2 17",
      "moves": [
       "d3d8",
       "e7d8",
       "d1d8"
      ],
      "rating": 1700
     }
    ]
   },
   {
    "id": "utok",
    "icon": "⚔",
    "name": "Útok na kráľa",
    "theory": "Keď je súperov kráľ slabo chránený, priveď figúry bližšie a udri.",
    "example": {
     "fen": "r1b2rk1/6p1/p1p1p2p/3p3q/2p2PR1/P1P1PQ1P/2P5/1RB4K w - - 1 24",
     "moves": [
      "g4g7",
      "g8g7",
      "f3h5"
     ],
     "rating": 800
    },
    "puzzles": [
     {
      "fen": "4r1k1/7p/p2p1bp1/1p1P1bN1/1Pp2P1Q/P5PP/6BK/2q5 w - - 0 41",
      "moves": [
       "h4h7",
       "g8f8",
       "h7f7"
      ],
      "rating": 900
     },
     {
      "fen": "r4rk1/5ppp/p1pb4/3p1P2/4N1Pq/2P1B3/PP5P/R2Q1RK1 b - - 0 16",
      "moves": [
       "h4h2"
      ],
      "rating": 1075
     },
     {
      "fen": "4Rnk1/1p3p2/2br1Qp1/2qp3p/p7/P6P/B4PP1/4R1K1 w - - 2 32",
      "moves": [
       "e8f8",
       "g8f8",
       "f6h8"
      ],
      "rating": 1250
     },
     {
      "fen": "r4r1k/4Nppp/p7/2pN1b2/3PnP2/6qP/PPP1Q1P1/R3R2K b - - 6 19",
      "moves": [
       "e4f2",
       "h1g1",
       "f2h3"
      ],
      "rating": 1425
     },
     {
      "fen": "r2q1rk1/pbp2pb1/1p1pp1p1/n5n1/3BP3/P1NP3Q/BPP2PP1/R3K2R w KQ - 0 15",
      "moves": [
       "h3h8",
       "g7h8",
       "h1h8"
      ],
      "rating": 1600
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "rqb1r3/5k1p/pn3Pp1/1pNp4/1P1B2n1/2P5/P1BQ2PP/R4RK1 b - - 4 24",
    "moves": [
     "b8h2"
    ],
    "rating": 1020
   },
   {
    "fen": "5r1k/1RR5/6pp/p7/P7/3P3P/B3nbPK/8 b - - 3 35",
    "moves": [
     "f2g3",
     "h2h1",
     "f8f1"
    ],
    "rating": 1107
   },
   {
    "fen": "r2q2nk/pb3p1r/1p2p1p1/2p1n1N1/3pPNP1/3P1P2/PPP3B1/2KR3R w - - 0 21",
    "moves": [
     "h1h7"
    ],
    "rating": 1193
   },
   {
    "fen": "b5k1/2q3pp/1p2p3/1P1nNp2/3PnP2/R1p1P3/4B1PP/2B3K1 w - - 0 28",
    "moves": [
     "a3a8",
     "c7b8",
     "a8b8"
    ],
    "rating": 1280
   },
   {
    "fen": "r1r4k/4pQbp/2bp2p1/p1P3N1/5P2/P6P/BPq3P1/R6K w - - 1 26",
    "moves": [
     "f7g8",
     "c8g8",
     "g5f7"
    ],
    "rating": 1367
   },
   {
    "fen": "4rr1k/ppR1Np2/4q1pp/8/1P1pP3/P2P1P2/7P/2Q3K1 w - - 1 30",
    "moves": [
     "c1h6"
    ],
    "rating": 1453
   },
   {
    "fen": "4rkr1/p1Q5/3p1p2/7p/3bP1q1/5nB1/PP3P1P/3R1R1K w - - 0 23",
    "moves": [
     "g3d6",
     "e8e7",
     "c7e7"
    ],
    "rating": 1540
   },
   {
    "fen": "6k1/1p2Bqpp/p7/8/P3p1n1/1PQP4/2P1N1PP/6K1 b - - 0 25",
    "moves": [
     "f7f2",
     "g1h1",
     "f2f1",
     "e2g1",
     "g4f2"
    ],
    "rating": 1627
   },
   {
    "fen": "r6k/pp2b1pp/2n3r1/3Q4/3P4/2N1Bq2/PP3PB1/R4RK1 b - - 2 24",
    "moves": [
     "g6g2",
     "g1h1",
     "f3h3"
    ],
    "rating": 1713
   },
   {
    "fen": "6k1/3N2p1/pR4Bp/8/2P2P2/1Pb2b2/P5r1/1K6 b - - 2 41",
    "moves": [
     "g2g6",
     "b6g6",
     "f3e4",
     "b1c1",
     "e4g6"
    ],
    "rating": 1800
   }
  ]
 },
 {
  "id": "c9",
  "icon": "🏁",
  "name": "Koncovky",
  "desc": "Keď je figúr málo, rozhoduje každý pešiak.",
  "lessons": [
   {
    "id": "premena",
    "icon": "👑",
    "name": "Premena pešiaka",
    "theory": "Pešiak na poslednom rade sa zmení na dámu. Niekedy treba najprv odstrániť strážcu premeny.",
    "example": {
     "fen": "2r5/7p/4pk1b/1p6/3NP3/1P3P2/PP1p2P1/1K1R4 b - - 2 32",
     "moves": [
      "c8c1",
      "d1c1",
      "d2c1q"
     ],
     "rating": 603
    },
    "puzzles": [
     {
      "fen": "4r1k1/pp3ppp/8/8/1P1R4/P4P2/2Q1p1PP/6K1 b - - 0 25",
      "moves": [
       "e2e1q"
      ],
      "rating": 698
     },
     {
      "fen": "8/1P4p1/5p2/1K3k2/8/5P2/1r5p/1R6 w - - 4 47",
      "moves": [
       "b1b2",
       "h2h1q",
       "b7b8q"
      ],
      "rating": 901
     },
     {
      "fen": "1q5k/3P1Qpp/8/5p2/5P2/5B1P/3q2PK/5b2 w - - 1 40",
      "moves": [
       "f7e8",
       "b8e8",
       "d7e8q"
      ],
      "rating": 1102
     },
     {
      "fen": "6k1/1p3ppp/2q1P3/6N1/1B1p4/3P2n1/2r3PP/1R4K1 w - - 0 26",
      "moves": [
       "e6f7",
       "g8h8",
       "f7f8q"
      ],
      "rating": 1299
     },
     {
      "fen": "8/1P6/R2p3p/3PbB2/pr1k2P1/8/8/3K4 w - - 9 53",
      "moves": [
       "a6a4",
       "b4a4",
       "b7b8q"
      ],
      "rating": 1502
     }
    ]
   },
   {
    "id": "postup",
    "icon": "🏃",
    "name": "Postúpený pešiak",
    "theory": "Pešiak blízko premeny je ako ďalšia figúra — súper mu musí venovať pozornosť. Využi to!",
    "example": {
     "fen": "6k1/b2P1ppp/p3p3/P7/5P2/6rP/4K3/8 w - - 0 46",
     "moves": [
      "d7d8r"
     ],
     "rating": 802
    },
    "puzzles": [
     {
      "fen": "2b5/8/p7/1pN1k2p/1P3pp1/P7/4N1KP/8 b - - 1 40",
      "moves": [
       "f4f3",
       "g2f2",
       "f3e2"
      ],
      "rating": 901
     },
     {
      "fen": "8/8/4p1pp/2nk4/Pp1ppP2/1P1P2P1/3NPK1P/8 b - - 3 37",
      "moves": [
       "e4e3",
       "f2e1",
       "e3d2"
      ],
      "rating": 1077
     },
     {
      "fen": "4B3/P4p1p/6p1/2pb4/2p5/2K3kP/8/8 w - - 1 43",
      "moves": [
       "e8f7",
       "d5f7",
       "a7a8q"
      ],
      "rating": 1249
     },
     {
      "fen": "5r2/p1p1Pkpp/4Nnq1/8/b2n4/7P/PP3PP1/2K1R2R w - - 0 24",
      "moves": [
       "e7f8q"
      ],
      "rating": 1427
     },
     {
      "fen": "r2r1bk1/5ppp/p7/8/3Bq3/4p1P1/P1N2P1P/1R1Q1RK1 b - - 1 31",
      "moves": [
       "e3e2",
       "d1e2",
       "e4e2"
      ],
      "rating": 1600
     }
    ]
   },
   {
    "id": "pesiakova",
    "icon": "♙",
    "name": "Pešiaková koncovka",
    "theory": "Len kráľ a pešiaci. Rozhoduje aktivita kráľa, opozícia a počítanie ťahov k premene.",
    "example": {
     "fen": "6k1/1p4P1/p5K1/8/P6P/2p5/8/8 w - - 0 59",
     "moves": [
      "h4h5",
      "c3c2",
      "h5h6",
      "a6a5",
      "h6h7"
     ],
     "rating": 855
    },
    "puzzles": [
     {
      "fen": "8/p4p1p/2p5/4pp2/5k1P/5P2/PPP2KP1/8 w - - 0 28",
      "moves": [
       "g2g3"
      ],
      "rating": 920
     },
     {
      "fen": "2k5/2P2p2/2K3p1/3P4/8/7p/8/8 w - - 0 55",
      "moves": [
       "d5d6",
       "h3h2",
       "d6d7"
      ],
      "rating": 1190
     },
     {
      "fen": "8/5p1k/4pK1P/3pPp2/p1pP4/P1P5/1P6/8 b - - 2 47",
      "moves": [
       "f5f4",
       "f6f7",
       "f4f3",
       "f7e6",
       "f3f2"
      ],
      "rating": 1400
     },
     {
      "fen": "8/8/6pp/8/5k1K/5PPP/8/8 b - - 0 42",
      "moves": [
       "f4f3",
       "g3g4",
       "f3f4",
       "g4g5",
       "h6g5"
      ],
      "rating": 1668
     },
     {
      "fen": "8/8/1k6/ppppK3/P2P4/1PP5/8/8 b - - 1 66",
      "moves": [
       "c5c4",
       "b3c4",
       "b5a4"
      ],
      "rating": 1908
     }
    ]
   },
   {
    "id": "vezova",
    "icon": "♜",
    "name": "Vežová koncovka",
    "theory": "Najčastejšia koncovka v partii. Aktívna veža a šachy zboku často rozhodnú.",
    "example": {
     "fen": "R7/8/2p5/1p6/1kr5/p2K2R1/8/8 b - - 5 58",
     "moves": [
      "c4c3",
      "d3e4",
      "c3g3"
     ],
     "rating": 700
    },
    "puzzles": [
     {
      "fen": "8/6pk/6p1/R5P1/1p6/7P/P5r1/K4R1r b - - 2 36",
      "moves": [
       "h1f1"
      ],
      "rating": 799
     },
     {
      "fen": "6R1/8/3k2p1/4pp2/6P1/3PKP1p/2r4P/8 b - - 4 33",
      "moves": [
       "f5f4",
       "e3e4",
       "c2e2"
      ],
      "rating": 999
     },
     {
      "fen": "8/1k6/4P3/3P3p/R4K2/p6r/8/8 b - - 0 43",
      "moves": [
       "h3h4",
       "f4f5",
       "h4a4",
       "e6e7",
       "a4a8"
      ],
      "rating": 1200
     },
     {
      "fen": "4k3/4P2p/6p1/6P1/1K2R2P/2pr4/8/8 b - - 1 50",
      "moves": [
       "c3c2",
       "e4c4",
       "d3d4",
       "c4d4",
       "c2c1q"
      ],
      "rating": 1400
     },
     {
      "fen": "8/6p1/R6P/4k1P1/8/5PK1/p7/r7 b - - 0 42",
      "moves": [
       "a1g1",
       "g3f2",
       "a2a1q"
      ],
      "rating": 1600
     }
    ]
   }
  ],
  "exam": [
   {
    "fen": "8/1pr2k2/p6R/2p1p1p1/1P4P1/4K2P/8/8 w - - 0 42",
    "moves": [
     "h6h7",
     "f7e6",
     "h7c7"
    ],
    "rating": 825
   },
   {
    "fen": "8/8/6pp/5p1k/4RP1P/6K1/8/8 b - - 0 59",
    "moves": [
     "f5e4",
     "g3h3",
     "e4e3",
     "h3g3",
     "e3e2"
    ],
    "rating": 944
   },
   {
    "fen": "8/kPK5/P7/8/8/8/5P2/7q w - - 1 49",
    "moves": [
     "b7b8q",
     "a7a6",
     "b8b6"
    ],
    "rating": 1064
   },
   {
    "fen": "2R5/3p1r1p/6k1/4P3/2P2PK1/1r6/2R5/8 b - - 1 51",
    "moves": [
     "h7h5",
     "g4h4",
     "f7f4"
    ],
    "rating": 1183
   },
   {
    "fen": "R7/P6k/6p1/6Kp/5r1P/8/8/8 b - - 1 58",
    "moves": [
     "f4f5"
    ],
    "rating": 1303
   },
   {
    "fen": "8/8/4kBK1/4Pp2/4b2P/6P1/8/8 b - - 0 46",
    "moves": [
     "f5f4",
     "g6g5",
     "f4f3",
     "g5f4",
     "f3f2"
    ],
    "rating": 1422
   },
   {
    "fen": "8/1b6/4p1k1/4P3/6P1/2R2pP1/1r6/5RK1 b - - 1 48",
    "moves": [
     "b2g2",
     "g1h1",
     "f3f2",
     "f1f2",
     "g2f2"
    ],
    "rating": 1542
   },
   {
    "fen": "k7/2P1R3/ppq5/2p2r2/N7/P1P2p2/1P2nP2/1K6 w - - 0 39",
    "moves": [
     "a4b6",
     "a8b7",
     "c7c8q"
    ],
    "rating": 1661
   },
   {
    "fen": "8/8/1pp5/p6p/PPP2K1k/8/8/8 w - - 0 35",
    "moves": [
     "c4c5",
     "b6c5",
     "b4a5"
    ],
    "rating": 1804
   },
   {
    "fen": "8/1pp1k2p/3p2pP/6P1/5P2/pP6/P1PK4/8 w - - 2 35",
    "moves": [
     "f4f5",
     "g6f5",
     "g5g6",
     "h7g6",
     "h6h7"
    ],
    "rating": 1926
   }
  ]
 }
]
