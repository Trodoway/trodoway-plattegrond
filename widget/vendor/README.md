# widget/vendor: zelf gehoste bestanden van derden

Sinds 11-12-2026 (regel Daniël: boekingswidget zo weinig mogelijk externe diensten) laadt de eigen boekingswidget (eigen.html) de datumkiezer van hier, niet van jsDelivr.

| Bestand | Bron | Licentie | sha256 (origineel) |
|---|---|---|---|
| cc-date-range-picker.js | CampingCare/public-claude-skills @ 708757e70164f657faa8b5910cff24e02dce9abc, skills/starfish-date-range-picker/assets/ | Apache-2.0 (Camping.care B.V.), gewijzigd: Lit-import lokaal | 134ab6c293a8c94a17b18648465ab6288f1cdc9147cbcf8468506f7b9b37ee2b |
| lit-3.2.0.js | npm lit 3.2.0 + lit-element 4.2.2 + lit-html 3.3.3 + @lit/reactive-element 2.1.2, esbuild-bundel | BSD-3-Clause (Google LLC) | n.v.t. (eigen bundel) |

Licentieteksten: LICENSE-Apache-2.0.txt, NOTICE-camping-care.txt (moet mee bij herverdelen, Apache-2.0 4d), LICENSE-lit-BSD-3-Clause.txt.

Let op: de datumkiezer bevat standaard-voorbeeldfoto's van picsum.photos (DEFAULT_ACCOMMODATIONS); die worden alleen getoond als de widget geen eigen accommodatielijst meegeeft.
