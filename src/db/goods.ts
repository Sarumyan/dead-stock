/* What Halvet & Sorn bought, written by hand. The generator in world.ts puts it in order. */

/** id, name, town, bank account, first used ('' = the day of its first order in these books) */
export const SUPPLIERS: [number, string, string, string, string][] = [
  [1, 'Kullberg Metal', 'Hallberg', '2204-117', '1991-03-04'],
  [2, 'Lindqvist Glass', 'Norrfall', '3310-482', '1991-03-04'],
  [3, 'Ostrand Wire and Cable', 'Karsund', '1187-209', '1991-03-04'],
  [4, 'Harbour Cafe', 'Vennby', '7731-044', '1991-03-04'],
  [5, 'Vennby Paper and Ink', 'Vennby', '7731-160', '1991-03-04'],
  [6, 'Brenner & Daughters', 'Stenvik', '5402-338', '1991-03-04'],
  [7, 'Karsund Computer Supplies', 'Karsund', '1187-640', '1991-03-05'],
  [8, 'Aldersund Tea Import', 'Aldersund', '6015-071', '1991-03-06'],
  [10, 'Hjelm Packing', 'Tornes', '4820-226', '1991-03-11'],
  [11, 'Petersen Animal Feed', 'Vennby', '7731-139', '1991-04-02'],
  [12, 'Svale Polish and Glue', 'Karsund', '1187-512', '1991-04-15'],
  [13, 'Norrfall Enamel', 'Norrfall', '3310-095', '1991-06-10'],
  [14, 'Tideman Hardware', 'Vennby', '7731-251', '1991-06-24'],
  [15, 'Aldersund Sawmill', 'Aldersund', '6015-330', '1991-09-16'],
  [16, 'Eklund Textiles', 'Ekby', '2951-184', '1992-01-20'],
  [17, 'Vennby Coal and Coke', 'Vennby', '7731-007', '1992-10-05'],
  [18, 'Fossum Foundry', 'Marhavn', '5077-413', '1993-02-08'],
  [19, 'Strand Electrical', 'Karsund', '1187-778', '1993-05-17'],
  [21, 'Northern Porcelain', 'Ekby', '2951-602', '1994-03-14'],
  [22, 'Lissa Fair Office', 'Lissa', '8140-020', '1994-08-22'],
  [23, 'Dahl Printing', 'Vennby', '7731-419', '1995-01-30'],
  [24, 'Solberg Safety', 'Tornes', '4820-551', '1995-11-06'],
  [25, 'Nilsen Art Supplies', 'Hallberg', '2204-863', '1996-04-22'],
  [28, 'Murray & Pike', 'Leith', '9002-181', ''],
  [29, 'Ekby Felt and Cork', 'Ekby', '2951-377', ''],
  [30, 'Lindqist Glass', 'Norrfall', '3310-482', ''],
  [32, 'Brenner and Daughters', 'Stenvik', '5402-338', ''],
  [33, 'Marhavn Rope and Tarpaulin', 'Marhavn', '5077-290', ''],
  [35, 'Bright Morning Office Systems', 'Lissa', '8140-615', ''],
  [36, 'Motivation by Post', 'Karsund', '1187-933', ''],
  [38, 'Vennby Sign and Banner', 'Vennby', '7731-532', ''],
  [39, 'Presto Coffee Machines', 'Hallberg', '2204-706', ''],
  [41, 'Nordwald Timber', 'Karsund', '7731-905', ''],
  [42, 'Vennby Dairy', 'Vennby', '7731-068', ''],
  [43, 'Synergy Stationery Direct', 'Lissa', '8140-742', ''],
  [46, 'Fjell Seating', 'Tornes', '4820-394', ''],
  [49, 'Blue Sky Team Days', 'Lissa', '8140-808', ''],
  [55, 'Tornes Umbrellas', 'Tornes', '4820-673', ''],
  [57, 'Nord-Wald Timber', 'Karsund', '7731-905', ''],
  [58, 'Lissa Carpet Hire', 'Lissa', '8140-266', ''],
  [60, 'Stenvik Clocks', 'Stenvik', '5402-915', ''],
];

/** Things the storekeeper buys again and again: code, item, supplier, kg each, crowns each, usual amounts, how often. */
export interface Staple { code: string; item: string; supplier: number; kg: number; price: number; amounts: number[]; often: number; winter?: boolean }
const s = (code: string, item: string, supplier: number, kg: number, price: number, amounts: number[], often = 1, winter = false): Staple =>
  ({ code, item, supplier, kg, price, amounts, often, winter });

export const BY_LORRY: Staple[] = [
  s('BR', 'Brass rod, 12 mm', 1, 7, 96, [30, 36, 40, 48, 60], 1.6),
  s('BR', 'Brass rod, 20 mm', 1, 12, 158, [16, 20, 24, 30], 1.1),
  s('BT', 'Brass tube, 16 mm', 1, 5, 82, [40, 50, 60, 80], 1.4),
  s('BS', 'Brass sheet, 1 mm', 1, 17, 240, [10, 12, 15, 20], 1.1),
  s('CU', 'Copper sheet, thin', 1, 14, 255, [12, 15, 18], 0.7),
  s('GS', 'Glass shades, green, crate of 12', 2, 19, 340, [12, 15, 18, 24], 1.6),
  s('GS', 'Glass shades, opal, crate of 12', 2, 18, 315, [10, 12, 15, 20], 1.2),
  s('GS', 'Glass shades, amber, crate of 12', 2, 19, 330, [9, 10, 12], 0.6),
  s('GC', 'Glass chimneys, crate of 24', 2, 16, 210, [12, 14, 16, 20], 0.9),
  s('LF', 'Lamp feet, cast iron, round', 18, 9, 74, [40, 50, 60, 80], 1.3),
  s('LF', 'Lamp feet, cast iron, square', 18, 11, 81, [30, 40, 50], 0.8),
  s('CW', 'Counterweights, box', 18, 21, 130, [10, 12, 16], 0.7),
  s('AR', 'Swing arms, crate of 10', 6, 24, 420, [8, 10, 12, 14], 1),
  s('TB', 'Table lamp bases, turned, crate of 6', 6, 22, 380, [8, 10, 12, 15], 1.2),
  s('BK', 'Brackets for the wall, crate of 10', 6, 16, 270, [10, 12, 15], 0.8),
  s('HK', 'Ceiling hooks, crate of 200', 6, 33, 190, [6, 8, 9], 0.5),
  s('CA', 'Cable, cloth-covered, drum', 3, 26, 410, [8, 10, 12], 1.1),
  s('CA', 'Cable, black, drum', 3, 29, 360, [7, 8, 10], 0.8),
  s('ES', 'Enamel shades, white, crate of 10', 13, 23, 460, [8, 10, 12], 1),
  s('ES', 'Enamel shades, a sort of blue, crate of 10', 13, 23, 460, [7, 8, 10], 0.6),
  s('PI', 'Porcelain lamp holders, crate of 50', 21, 28, 390, [6, 8, 10], 0.8),
  s('PL', 'Plaster for moulds, sack', 21, 25, 34, [10, 12, 16], 0.7),
  s('CN', 'Cartons, flat, bundle of 25', 10, 14, 45, [20, 24, 30, 40], 1.2),
  s('ST', 'Packing straw, bale', 10, 18, 28, [12, 15, 20, 25], 1),
  s('CR', 'Packing crates, pine', 15, 11, 64, [20, 24, 30], 0.9),
  s('SB', 'Shelf boards, pine', 15, 13, 85, [15, 18, 20], 0.5),
  s('CK', 'Coke for the boiler, sack', 17, 50, 38, [16, 20, 24, 30], 1.5, true),
  s('SA', 'Sand, for lamps that fall over, sack', 14, 25, 19, [10, 12, 14], 0.5),
];

export const BY_POST: Staple[] = [
  s('SC', 'Screws, brass, box of 500', 14, 2, 34, [4, 6, 8, 10], 1.5),
  s('SC', 'Screws, the other ones, box of 500', 14, 2, 29, [3, 4, 5], 0.7),
  s('NU', 'Wing nuts, box of 200', 14, 1.5, 26, [2, 3, 4], 0.9),
  s('RF', 'Rubber feet, bag of 100', 14, 0.8, 22, [4, 5, 6], 1),
  s('LH', 'Lamp holders, bakelite, box of 50', 19, 3, 145, [3, 4, 5, 6], 1.3),
  s('SW', 'Switches, toggle, box of 50', 19, 2, 160, [2, 3, 4], 1.2),
  s('SW', 'Switches, with a little chain, box of 20', 19, 2, 118, [2, 3, 4], 0.9),
  s('LB', 'Light bulbs, 40 W, box of 100', 19, 4, 110, [2, 3, 4], 1.2),
  s('LB', 'Light bulbs, 60 W, box of 100', 19, 4, 118, [1, 2, 3], 0.9),
  s('FU', 'Fuses, box of 100', 19, 0.6, 31, [1, 2, 3], 0.7),
  s('PG', 'Plugs, box of 50', 19, 3, 92, [3, 4, 6], 1.1),
  s('SO', 'Solder, reel', 14, 1, 48, [4, 6, 8], 1),
  s('GU', 'Glue, strong, tin', 12, 1, 27, [3, 4, 6], 0.7),
  s('GU', 'Glue, very strong, tin', 12, 1, 39, [2, 3, 4], 0.7),
  s('MP', 'Metal polish, tin', 12, 0.7, 19, [6, 10, 12], 1.1),
  s('LQ', 'Lacquer, clear, tin', 12, 1.2, 44, [4, 6, 8], 0.9),
  s('BW', 'Beeswax, block', 12, 0.5, 16, [5, 6, 10], 0.5),
  s('EM', 'Emery cloth, roll', 14, 1, 23, [4, 6], 0.8),
  s('GO', 'Cotton gloves, white, dozen pairs', 24, 0.6, 42, [2, 3, 4], 0.9),
  s('GG', 'Safety goggles', 24, 0.2, 38, [2, 3, 5], 0.4),
  s('FD', 'Felt discs, green, bag of 200', 16, 0.5, 18, [4, 6, 8], 1),
  s('FR', 'Fringe, silk, by the roll', 16, 1.1, 88, [2, 3, 4], 0.7),
  s('SG', 'String, ball', 10, 0.5, 7, [10, 12, 20], 0.9),
  s('TP', 'Packing tape, box of 24 rolls', 10, 4, 62, [2, 3, 4], 0.9),
  s('LA', 'Labels, FRAGILE, roll', 23, 0.6, 24, [4, 6, 10], 0.8),
  s('LA', 'Labels, THIS WAY UP, roll', 23, 0.6, 24, [4, 6], 0.6),
  s('DB', 'Drill bits, set', 14, 0.4, 56, [1, 2, 3], 0.5),
  s('LC', 'Lamp chain, brass, 10 metres', 6, 1.6, 47, [6, 8, 12], 0.9),
  s('SR', 'Shade rings, box of 100', 6, 1.8, 66, [2, 3, 4], 0.9),
  s('RG', 'Rags, clean, sack', 16, 4, 12, [2, 3, 4], 0.7),
];

/**
 * Everything bought once or for a reason.
 * date | who | code | item | supplier | pieces | kg each | crowns each | lorry (if by lorry)
 */
export const SPECIAL = `
1997-01-07|VH|DP|Drawing paper, large sheets, pack|25|3|2|46
1997-01-16|VH|PE|Pencils, soft, dozen|25|2|0.2|24
1997-02-05|VH|GX|Glass sample, green|2|4|1|35
1997-02-13|VH|GX|Glass sample, green, but more like a lake|2|4|1|35
1997-02-27|VH|CY|Modelling clay, grey, block|25|4|5|31
1997-03-19|VH|SK|Silk, moss green, metre|16|6|0.2|72
1997-04-10|VH|DP|Drawing paper, large sheets, pack|25|3|2|46
1997-04-24|VH|RP|Rice paper, roll|25|2|1|64
1997-05-15|VH|SE|Sea glass, sorted by colour, jar|25|3|1.4|28
1997-06-05|VH|IN|Ink, brown, bottle|25|2|0.3|17
1997-06-19|VH|SL|Slates from an old school roof|15|14|18|22|lorry
1997-07-03|VH|SK|Silk, colour of weak tea, metre|16|5|0.2|72
1997-08-14|VH|PE|Pencils, soft, dozen|25|3|0.2|24
1997-08-28|VH|CY|Modelling clay, grey, block|25|4|5|31
1997-09-11|VH|TR|Tracing paper, roll|25|3|1|38
1997-09-25|VH|CO|Copper wire, to bend during meetings, reel|3|2|1|41
1997-10-09|VH|DP|Drawing paper, large sheets, pack|25|4|2|46
1997-10-30|VH|GX|Glass sample, the green of 1961|2|6|1|52
1997-11-13|VH|BI|Book about lighthouses|25|1|2|94
1997-12-04|VH|SK|Silk, dark green, metre|16|8|0.2|76
1997-12-16|VH|ER|Erasers, box|25|2|0.4|14
1998-01-15|VH|DP|Drawing paper, large sheets, pack|25|3|2|48
1998-01-29|VH|PE|Pencils, soft, dozen|25|3|0.2|25
1998-02-19|VH|GX|Glass sample, green, slightly wrong|2|3|1|36
1998-02-26|VH|GX|Glass sample, green, wrong in the right way|2|3|1|36
1998-03-12|VH|CY|Modelling clay, white, block|25|3|5|33
1998-03-26|VH|BN|Birch twigs, bundle|25|2|1|12
1998-04-16|VH|RP|Rice paper, roll|25|2|1|66
1998-04-30|VH|MI|Hand mirror, round|25|1|0.6|39
1998-05-14|VH|DP|Drawing paper, large sheets, pack|25|3|2|48
1998-06-04|VH|SK|Silk, green again, metre|16|6|0.2|76
1998-06-18|VH|SE|Sea glass, green only, jar|25|2|1.4|34
1998-07-09|VH|TR|Tracing paper, roll|25|2|1|39
1998-08-13|VH|PE|Pencils, soft, dozen|25|2|0.2|25
1998-08-27|VH|IN|Ink, green, bottle|25|2|0.3|18
1998-09-10|VH|DP|Drawing paper, large sheets, pack|25|3|2|48
1998-09-24|VH|SX|Sketchbook, fits in a coat pocket|25|2|0.3|29
1998-10-08|VH|GX|Glass sample, green, for the window lamp|2|2|1|38
1998-10-22|VH|SK|Silk, the last of the moss green, metre|16|4|0.2|79
1998-11-05|VH|PE|Pencils, soft, that write lying down, dozen|25|1|0.2|27
1997-01-13|PS|BC|Brochures, spring, box of 500|23|3|9|210
1997-01-27|PS|VC|Business cards, P. Sorn, box of 250|23|2|1|65
1997-02-10|PS|SM|Sample case, for salesman|10|1|6|240
1997-02-19|PS|FA|Fair stand, panels|22|10|24|185|lorry
1997-02-24|PS|FA|Fair stand, one week|22|1|2|1850
1997-02-25|PS|FA|Tablecloth for the fair stand|16|2|1|88
1997-04-07|PS|BO|Bowl, for other people's business cards|21|1|2|45
1997-05-12|PS|LT|Leaflets, "Light for All", bundle|23|6|5|74
1997-06-09|PS|PN|Pens with the firm's name, box of 100|23|2|1|135
1997-06-23|PS|PN|Pens with the firm's name, spelled right, box of 100|23|2|1|135
1997-08-18|PS|BC|Brochures, autumn, box of 500|23|3|9|210
1997-09-01|PS|FA|Fair stand, one week|22|1|2|1900
1997-09-15|PS|FA|Tablecloth, less slippery|16|1|1|96
1997-10-20|PS|SP|Spotlights for the fair stand|19|6|2|115
1997-11-24|PS|XC|Christmas cards, lamp in snow, box of 100|23|3|2|82
1997-12-08|PS|LT|Leaflets, "Brighter Together", bundle|23|4|5|74
1998-01-12|PS|BC|Brochures, spring, box of 500|23|3|9|215
1998-01-26|PS|SM|Sample case, with better handle|10|1|6|255
1998-02-23|PS|FA|Fair stand, one week|22|1|2|1950
1998-03-09|PS|HA|Hat stand, for customers with hats|14|1|7|110
1998-04-20|PS|VC|Business cards, P. Sorn, box of 250|23|2|1|68
1998-05-18|PS|LT|Leaflets, "Why Not a Lamp?", bundle|23|6|5|76
1998-06-08|PS|MU|Mugs with a lamp on, dozen|21|4|5|132
1998-08-17|PS|BC|Brochures, autumn, box of 500|23|3|9|215
1998-08-31|PS|CB|Folding chair, for standing beside|46|2|5|94
1998-09-07|PS|FA|Fair stand, one week|22|1|2|1950
1998-09-07|PS|SP|Spotlights for the fair stand|19|4|2|118
1998-10-19|PS|CP|Carpet, green, hired in September, not returned|58|1|28|320
1998-11-23|PS|XC|Christmas cards, lamp in snow again, box of 100|23|3|2|84
1997-01-06|ID|LE|Ledger, ruled, 200 pages|5|3|1.4|62
1997-01-15|ID|IC|Index cards, white, box of 500|5|2|1.2|33
1997-01-22|ID|RD|Red pencils, dozen|5|2|0.2|21
1997-02-12|ID|FL|Floppy disks, box of 10|7|2|0.3|58
1997-02-26|ID|RI|Printer ribbon|7|3|0.2|44
1997-03-12|ID|RS|Rubber stamp, CHECKED|23|1|0.1|36
1997-03-20|ID|FC|Filing cabinet, steel, four drawers|14|4|46|390|lorry
1997-04-16|ID|PP|Printer paper, folded, box|7|3|8|72
1997-05-07|ID|EN|Envelopes, brown, box of 500|5|2|4|49
1997-05-28|ID|SD|Squared paper, for any further letters to Leith|5|1|0.5|15
1997-06-25|ID|IN|Ink, blue-black, bottle|5|3|0.3|16
1997-07-09|ID|IC|Index cards, white, box of 500|5|2|1.2|33
1997-08-13|ID|RD|Red pencils, dozen|5|2|0.2|21
1997-08-27|ID|KS|Kitchen scales, accurate|14|1|2|128
1997-09-17|ID|RI|Printer ribbon|7|3|0.2|44
1997-10-08|ID|RS|Rubber stamp, CHECKED AGAIN|23|1|0.1|36
1997-10-22|ID|DC|Dust cover for the computer|7|1|0.4|39
1997-11-12|ID|CL|Calendar 1998, with week numbers|5|6|0.3|18
1997-12-03|ID|LE|Ledger, ruled, 200 pages|5|3|1.4|64
1997-12-17|ID|CE|Candles for the office, plain, box|5|1|1|22
1998-01-14|ID|IC|Index cards, white, box of 500|5|2|1.2|34
1998-01-28|ID|PP|Printer paper, folded, box|7|3|8|74
1998-02-11|ID|RD|Red pencils, dozen|5|3|0.2|22
1998-02-25|ID|EP|Ear plugs, box|24|1|0.1|19
1998-03-25|ID|FL|Floppy disks, box of 10|7|2|0.3|56
1998-04-08|ID|RI|Printer ribbon|7|3|0.2|45
1998-05-06|ID|SV|Sign, PLEASE KNOCK|38|1|0.5|48
1998-05-20|ID|IN|Ink, blue-black, bottle|5|3|0.3|17
1998-06-10|ID|DE|Draught excluder, for desk F|14|1|1.5|26
1998-07-01|ID|IC|Index cards, white, box of 500|5|2|1.2|34
1998-07-08|ID|EN|Envelopes, brown, box of 500|5|2|4|51
1998-08-12|ID|RD|Red pencils, dozen|5|3|0.2|22
1998-09-02|ID|PP|Printer paper, folded, box|7|2|8|74
1998-09-16|ID|MG|Magnifying glass|25|1|0.3|42
1998-10-07|ID|RI|Printer ribbon|7|2|0.2|45
1998-10-14|ID|BX|Card box, red, with lid|5|2|1.5|37
1998-11-11|ID|CL|Calendar 1999, with week numbers|5|6|0.3|19
1998-11-24|ID|CM|Chamois leather, for one window|14|1|0.2|24
1998-11-25|ID|KU|Cushion, for sitting by a window|16|1|0.8|46
1997-01-08|OT|DO|Dog biscuits|11|4|1.5|15
1997-02-03|OT|DO|Dog biscuits|11|4|1.5|15
1997-03-03|OT|DO|Dog biscuits|11|4|1.5|15
1997-04-02|OT|DO|Dog biscuits|11|5|1.5|15
1997-05-05|OT|DO|Dog biscuits|11|4|1.5|15
1997-06-02|OT|DO|Dog biscuits|11|5|1.5|15
1997-07-07|OT|DO|Dog biscuits|11|5|1.5|15
1997-08-04|OT|DO|Dog biscuits|11|5|1.5|15
1997-09-01|OT|DO|Dog biscuits|11|6|1.5|15
1997-10-06|OT|DO|Dog biscuits|11|5|1.5|15
1997-11-03|OT|DO|Dog biscuits|11|6|1.5|15
1997-12-01|OT|DO|Dog biscuits|11|6|1.5|15
1997-12-18|OT|DO|Dog biscuits, Christmas shapes|11|2|1.5|22
1998-01-07|OT|DO|Dog biscuits|11|6|1.5|16
1998-02-09|OT|DO|Dog biscuits|11|6|1.5|16
1998-03-04|OT|DO|Dog biscuits|11|6|1.5|16
1998-04-06|OT|DO|Dog biscuits|11|6|1.5|16
1998-05-04|OT|DO|Dog biscuits|11|7|1.5|16
1998-06-03|OT|DO|Dog biscuits|11|6|1.5|16
1998-07-06|OT|DO|Dog biscuits|11|7|1.5|16
1998-08-05|OT|DO|Dog biscuits|11|7|1.5|16
1998-09-07|OT|DO|Dog biscuits|11|7|1.5|16
1998-10-05|OT|DO|Dog biscuits|11|7|1.5|16
1998-11-04|OT|DO|Dog biscuits|11|8|1.5|16
1997-01-10|OT|WS|Slip books, weighbridge, 100 slips|23|2|0.4|31
1997-01-21|OT|GR|Grit for the yard, sack|14|10|25|14|lorry
1997-02-17|OT|PE|Pencils, hard, dozen|5|1|0.2|19
1997-04-21|OT|BM|Broom|14|1|1|23
1997-06-11|OT|FG|Red flag, for stopping lorries|24|1|0.3|28
1997-07-16|OT|OA|Oil, for the weighbridge, can|14|2|1|21
1997-09-22|OT|TW|Test weight, 20 kg|24|2|20|140
1997-10-14|OT|DL|Dog lead, long|11|1|0.3|34
1997-10-15|OT|DL|Dog lead, longer|11|1|0.4|41
1997-11-18|OT|GR|Grit for the yard, sack|14|10|25|14|lorry
1998-01-20|OT|WS|Slip books, weighbridge, 100 slips|23|2|0.4|32
1998-02-10|OT|SF|Salt, for a frozen scale, sack|14|3|10|18
1998-02-12|OT|TH|Thermometer, outdoor|14|1|0.2|27
1998-03-18|OT|BM|Broom|14|1|1|24
1998-05-13|OT|BD|Blanket, brown, washable|11|1|1.2|49
1998-06-24|OT|BO|Bowl, heavy, does not tip|11|1|2|29
1998-08-19|OT|PE|Pencils, hard, dozen|5|1|0.2|20
1998-09-15|OT|OA|Oil, for the weighbridge, can|14|2|1|22
1998-10-13|OT|WS|Slip books, weighbridge, 100 slips|23|2|0.4|32
1998-10-21|OT|GR|Grit for the yard, sack|14|12|25|15|lorry
1997-01-28|RK|LD|Stepladder, five steps|14|1|9|165
1997-05-21|RK|TL|Trolley, two wheels|14|1|12|290
1997-05-29|RK|TL|Trolley, four wheels|14|1|19|410
1997-06-17|RK|GS|Glass shades, opal, crate of 12|30|12|18|315|lorry
1997-07-22|RK|FF|Fly paper, box|14|2|0.5|11
1997-05-07|RK|KR|Cork rings, bag of 100|29|4|0.6|21
1997-10-21|RK|TB|Table lamp bases, turned, crate of 6|32|10|22|380|lorry
1997-11-06|RK|TA|Tarpaulin, small|33|1|6|118
1997-12-11|RK|MT|Mousetraps, humane|14|6|0.2|13
1998-01-22|RK|KR|Cork rings, bag of 100|29|4|0.6|22
1998-02-17|RK|LD|Steps, shorter, after the ladder|14|1|5|98
1998-03-24|RK|TA|Tarpaulin, large|33|1|9|176
1998-04-22|RK|HL|Hard hat, for Mr Sorn|24|1|0.4|52
1998-05-26|RK|KR|Cork rings, bag of 100|29|5|0.6|22
1998-07-28|RK|FF|Fly paper, box|14|2|0.5|11
1998-09-29|RK|TA|Tarpaulin, very large|33|1|14|248
1998-10-28|RK|KR|Cork rings, bag of 100|29|4|0.6|22
1998-11-18|RK|TA|Tarpaulin, largest they had|33|1|19|335
1998-11-24|RK|CJ|Clipboards, for counting|5|6|0.3|17
1998-11-26|RK|PE|Pencils, hard, for counting, dozen|5|2|0.2|20
1998-11-30|RK|TO|Torch, for looking behind things|14|1|0.4|36
1998-02-03|CH|FS|Flip chart stand|35|1|8|385
1998-02-05|CH|PO|Poster, TEAMWORK, rowing boat|36|2|0.3|65
1998-02-10|CH|PO|Poster, VISION, mountain|36|1|0.3|65
1998-02-12|CH|FX|Flip chart paper, pad|35|4|2|38
1998-02-18|CH|BA|Banner, CHANGE IS A GIFT|38|1|2|290
1998-02-24|CH|KN|Sticky notes, yellow, box of 12|5|4|1|48
1998-03-03|CH|KM|Cappuccino machine|39|1|34|4850
1998-03-05|CH|PO|Poster, INTEGRITY, lighthouse|36|1|0.3|65
1998-03-10|CH|MA|Markers, thick, assorted, box|35|6|0.5|44
1998-03-19|CH|MK|Milk, for the machine, crate|42|2|12|36
1998-03-27|CH|KN|Sticky notes, five colours, box of 12|43|6|1|54
1998-04-02|CH|SU|Suggestion box|38|1|3|145
1998-04-07|CH|MK|Milk, for the machine, crate|42|2|12|36
1998-04-15|CH|SQ|Stress balls, smiling, bag of 20|43|2|1|85
1998-04-23|CH|OP|Office partitions, to take down barriers|35|10|22|275|lorry
1998-04-29|CH|BG|Beanbag, large, orange|46|2|6|310
1998-05-05|CH|MK|Milk, for the machine, crate|42|2|12|36
1998-05-11|CH|FX|Flip chart paper, pad|35|6|2|38
1998-05-19|CH|PO|Poster, SYNERGY, geese|36|2|0.3|65
1998-05-27|CH|NB|Name badges, set of 6|43|1|0.3|72
1998-06-03|CH|MK|Milk, for the machine, crate|42|2|12|36
1998-06-09|CH|TD|Team day, raft building, 6 places|49|1|1|2400
1998-06-16|CH|HT|Towels, for after the raft|16|6|0.5|32
1998-06-23|CH|KN|Sticky notes, heart-shaped, box of 12|43|3|1|66
1998-07-02|CH|MK|Milk, for the machine, crate|42|2|12|37
1998-07-07|CH|PO|Poster, TRUST, two hands and a rope|36|1|0.3|68
1998-07-21|CH|WD|Whiteboard, large|35|1|14|640
1998-07-30|CH|MA|Marker, for whiteboard, box|35|3|0.4|42
1998-08-06|CH|MK|Milk, for the machine, crate|42|2|12|37
1998-08-11|CH|RM|Remover, for the other marker|35|2|0.6|39
1998-08-20|CH|PO|Poster, OPENNESS, a door|36|1|0.3|68
1998-08-26|CH|CT|Conference table, in parts|46|9|24|360|lorry
1998-09-03|CH|MK|Milk, for the machine, crate|42|2|12|37
1998-09-09|CH|KC|Cocoa stencils, arrow and heart|39|1|0.1|58
1998-09-17|CH|UB|Umbrellas, FRESH START, dozen|55|2|6|420
1998-09-30|CH|FX|Flip chart paper, pad|35|6|2|39
1998-10-06|CH|MK|Milk, for the machine, crate|42|2|12|37
1998-10-12|CH|PO|Poster, HONESTY, a glass of water|36|1|0.3|68
1998-10-20|CH|KN|Sticky notes, five colours, box of 12|43|6|1|55
1998-10-29|CH|EG|Egg timers, for shorter meetings|60|6|0.2|33
1998-11-03|CH|MK|Milk, for the machine, crate|42|2|12|37
1998-11-10|CH|KA|Card, GET WELL SOON, extra large|36|1|0.2|29
1998-11-17|CH|PO|Poster, NEW BEGINNINGS, a sunrise|36|3|0.3|68
1998-11-20|CH|NP|Name plates for desks, magnetic, set of 6|43|1|0.6|96
1998-11-24|CH|MK|Milk, for the machine, crate|42|1|12|37
1998-11-26|CH|FO|Folders, CONFIDENTIAL, box|43|1|3|74
1997-04-08|RK|GL|Glass globes, hand-blown, small|28|48|9|64|lorry
1997-05-20|RK|GL|Glass globes, hand-blown, large|28|40|16|98|lorry
1997-10-02|RK|GL|Glass globes, hand-blown, small|28|60|9|64|lorry
1998-03-31|RK|GL|Glass globes, hand-blown, large|28|42|16|101|lorry
1998-06-25|RK|GL|Glass globes, hand-blown, medium|28|50|12|83|lorry
1998-10-15|RK|GL|Glass globes, hand-blown, large|28|44|16|101|lorry
1997-03-06|RK|LP|Lamp posts, cast iron, for the promenade|18|40|88|520|lorry
1997-08-21|RK|LF|Lamp feet, cast iron, for hotels|18|96|34|205|lorry
1998-01-13|RK|CK|Coke for the boiler, sack|17|70|50|38|lorry
1998-08-25|RK|LP|Lamp posts, cast iron, the second promenade|18|38|88|535|lorry
1997-11-20|RK|GC|Glass chimneys, crate of 24|2|20|16|210|lorry
1998-02-03|RK|CK|Coke for the boiler, sack|17|30|50|39|lorry
1998-02-04|RK|BR|Brass rod, 12 mm|1|40|7|99|lorry
1997-02-20|ID|HC|Buns, for the annual meeting|4|24|0.1|6
1997-12-15|ID|HC|Christmas lunch, six places, one under the table|4|6|1|68
1998-02-20|ID|HC|Buns, for the annual meeting|4|30|0.1|6
1998-06-12|ID|HC|Cake, NINETEEN YEARS OF OLLE|4|1|3|140
`;

/** What Olle Tamm writes when the dog has been out. w = winter only, s = summer only. Mostly he writes the plain one. */
export const DOG_REMARKS = [
  'Rain.', 'Sat in front.', 'Would not get out.', 'Muddy.', 'Driver did not mind.', 'w Snow.', 'Asleep.', 'Barked at a bus.',
  'Ate a label.', 'Good view, he says.', 's Warm day.', 'Straw in his ears.', 'Postman was out too.',
];
export const REMARKS = [
  'Rain.', 'w Snow on the roof. Swept it, weighed again.', 'Driver early.', 'Driver late. He knows.', 'Wind from the west.', 'Straw everywhere.',
  'Good brass.', 'Counted twice. Same.', 'New driver. Polite.', 'Flat tyre. Weighed after.', 'No dog today. Quiet.',
  'Fog. Heard it first.', 'w Ice on the plate. Salted.', 'Driver had a cold.', 'Tail light out. Told him.', 'Dog at the vet. He is fine.',
  'Rattles. Nothing broken.', 'Mr Sorn helped. Took longer.', 'Driver asked the way to Vennby. This is Vennby.', 's Sun.',
  'Backed in. Good at it.', 'Wrong gate first.', 'w Hail.', 'Gulls.', 'Mr Kask very pleased.', 'Heavy for its size.', 's Dusty.', 'Same driver. New hat.',
  'Paper wet. Numbers right.', 'Mr Halvet came out to look at the lorry. Liked it.', 'Miss Dolk came out to check the scale. It was right.',
  'w Icicle on the scale. Removed.', 'Door open. Shut it.', 'Radio on. Accordion.', 'w Dark already.',
];
