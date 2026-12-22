# Deployed site proof

Generated Tue, 22 Dec 2026 09:34:25 GMT against https://cs-commerce-students.vercel.app from a fresh, signed-out Pixel 7 phone context (Chromium).

## Signed-out check

- Cookies in the fresh phone context before any download: **0**
- `GET /dashboard` without signing in: HTTP **307** -> `/login?next=%2Fdashboard`
- No login was performed; every download below was a tap on the public Download button on the chapter / PYQs page.
- Wrong file id (`GET /api/notes/not-a-real-file-id`): HTTP **404**, body: `The file could not be found.`

## Files downloaded (17: one random file per subject library x 15, plus 2 papers)

| # | Kind | Class | Subject / chapter | File downloaded (saved name) | Bytes | SHA-256 (downloaded = source = manifest) | Pages | Page 1 vs source | Last page vs source | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Library | 11 | Accountancy / Introduction to Accounting | Introduction to Accounting - Notes.pdf | 8,161,277 | `fb363398d4d7551c8d8b4883311e7065a78dff2e588e106f458ed817a7ec8cf4` | 27 / 27 | match | match | PASS |
| 2 | Library | 11 | Business Studies / Sources of Business Finance | Sources of Business Finance - Definitions.pdf | 442,907 | `7c4c7c0b2f631126e9d3ab5ed546f41d2e49c10b6cfc147e0bebf7eb7a670768` | 12 / 12 | match | match | PASS |
| 3 | Library | 11 | Economics / Production and Costs | Production and Costs - Notes.pdf | 1,790,492 | `d1c310f604282424f5f19815e49a22404ad19ee1a153c85149dd71bdb3f2f70d` | 20 / 20 | match | match | PASS |
| 4 | Library | 11 | English Core / The Voice of the Rain | The Voice of the Rain - Long Answers.pdf | 747,715 | `9054a0830fe994077afe14677c44be4bc5d169bd6ea9c53fbb6c1fd117e95b96` | 8 / 8 | match | match | PASS |
| 5 | Library | 11 | Entrepreneurship / Business Finance and Arithmetic | Business Finance and Arithmetic - Long Answers.pdf | 893,368 | `d2e2f70c756018847bd0089db3a342e76306aa9c1cdabfe21750cd61dedf10a8` | 10 / 10 | match | match | PASS |
| 6 | Library | 11 | Informatics Practices / Dictionaries in Python | Dictionaries in Python - Practice Test.pdf | 1,573,294 | `39814335d713ff9caaddc063a5cbaf2aa154c9eb720067154f4309030b3cae2f` | 9 / 9 | match | match | PASS |
| 7 | Library | 11 | Information Technology / Networking and Internet | Networking and Internet - Short Answers.pdf | 154,139 | `4001b4a02b823551bd6bdf416d36e22e4e828682e91559b114b4dca5e2825a01` | 20 / 20 | match | match | PASS |
| 8 | Library | 12 | Accountancy / Accounting for Share Capital | Accounting for Share Capital - Definitions.pdf | 324,642 | `2b69d2d2d19752570f32f64fa3652f815bad85bf4ccfd39fc40ed112944fcb48` | 7 / 7 | match | match | PASS |
| 9 | Library | 12 | Business Studies / Financial Markets | Financial Markets - Practice Test.pdf | 735,210 | `c6bf2fc1108c4a7e4136d4f8d262ea5cf52e64e8acab95a0cadd3941e7e83ab6` | 18 / 18 | match | match | PASS |
| 10 | Library | 12 | Introductory Macroeconomics / Introduction to Macroeconomics | Introduction to Macroeconomics - Short Answers.pdf | 765,609 | `b50a10df0472c8682dfd659d11795490ef6bcc8c9f8739ee280f946ce1c5a396` | 19 / 19 | match | match | PASS |
| 11 | Library | 12 | Indian Economic Development / Liberalisation, Privatisation and Globalisation: An Appraisal | Liberalisation, Privatisation and Globalisation_ An Appraisal - Short Answers.pdf | 807,531 | `cf87fa2c4005c34c15c4c79e8518fdcd2e1e116475dc901005fd21fa21740645` | 20 / 20 | match | match | PASS |
| 12 | Library | 12 | English Core / Deep Water | Deep Water - MCQs.pdf | 913,345 | `3c8e4e9417fa20c069e826e556e7aa03acb11fd64f6317590cd9facb8fd3b266` | 23 / 23 | match | match | PASS |
| 13 | Library | 12 | Entrepreneurship / Entrepreneurial Opportunities | Entrepreneurial Opportunities - Quick Revision.pdf | 388,019 | `602b5862fdf5c50d222b625e017268d34c0dfe1e83a3630bf0cd6aa330f323b3` | 4 / 4 | match | match | PASS |
| 14 | Library | 12 | Informatics Practices / Joining Two Tables | Joining Two Tables - Definitions.pdf | 985,671 | `cdae63cba70bb4bdce5e993850984607bfe298074082bece4fd981404741784b` | 7 / 7 | match | match | PASS |
| 15 | Library | 12 | Information Technology / Web Based Applications | Web Based Applications - Short Answers.pdf | 547,317 | `e4ffde8b5ff8087bba40f3d3afa767574a8d3e6d6dd3e3deed85d091ad140a78` | 13 / 13 | match | match | PASS |
| 16 | Paper | 12 | Business Studies | Business Studies 2024 - Question Paper.pdf | 1,229,382 | `caafd9033c094f36cd033bbc70c0e45cb74fdbf607c7735c083180a8ce11d2d8` | 17 / 17 | match | match | PASS |
| 17 | Paper | 12 | English Core | English Core 2026 - Question Paper.pdf | 90,385 | `bcdc9997b86614e4a6740bf0960b4baad480cbae8bef0599cac50730f159adb0` | 21 / 21 | match | match | PASS |

Required 8 MB file: **Introduction to Accounting - Notes.pdf** - 8,161,277 bytes (8,161,277 expected), 27 pages, PASS.

Result: **17 / 17 downloads PASS** (15/15 libraries, 2/2 papers); wrong id 404 PASS.
