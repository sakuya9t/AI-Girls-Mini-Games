// All account IDs, network mappings, venue directories and session records are fictional.
const casebook = {
  easy: [
    {
      id: 'A-138', claim: 'Lisbon, Portugal', quote: 'I signed in at my desk after lunch.',
      evidence: [['Session IP', '192.0.2.18'], ['Device clock', 'UTC+08:00']],
      reference: [['192.0.2.18', 'Shanghai · mainland China'], ['192.0.2.81', 'Lisbon · Portugal']],
      interview: [
        ['Where is that desk?', 'I meant my home desk in Lisbon.', 'Where were you today?', 'At our Shanghai office. I used the desk there.'],
        ['Which device did you use?', 'My company laptop.', 'What does its login receipt say?', 'The signed office receipt says Shanghai, 14:06.']
      ],
      ban: true, reason: 'The session IP maps directly to Shanghai. The UTC+08:00 clock supports that match.'
    },
    {
      id: 'A-209', claim: 'Perth, Australia', quote: 'I was online before breakfast.',
      evidence: [['Session IP', '198.51.100.41'], ['Device clock', 'UTC+08:00']],
      reference: [['198.51.100.41', 'Perth · Australia'], ['198.51.100.14', 'Beijing · mainland China']],
      interview: [
        ['Where did you have breakfast?', 'At home in Perth.', 'Is that your usual address?', 'Yes. This was a home connection.'],
        ['Why does your clock show UTC+8?', 'That is the local time in Perth.', 'Which network did you use?', 'My Perth home broadband.']
      ],
      ban: false, reason: 'The IP maps to Perth. Perth shares its UTC offset with mainland China, so the clock alone cannot place the session there.'
    },
    {
      id: 'A-326', claim: 'Berlin, Germany', quote: 'My profile still lists the office where I started.',
      evidence: [['Session IP', '203.0.113.36'], ['Device clock', 'UTC+08:00']],
      reference: [['203.0.113.36', 'Shenzhen · mainland China'], ['203.0.113.63', 'Berlin · Germany']],
      interview: [
        ['Are you at your usual office?', 'I am on a temporary assignment.', 'Where is the assignment?', 'Shenzhen. I am here this week.'],
        ['Which network did you use?', 'The guest network at work.', 'What city is on the guest pass?', 'Shenzhen is printed on the pass.']
      ],
      ban: true, reason: 'The current session maps to Shenzhen. The profile describes an earlier office.'
    },
    {
      id: 'A-417', claim: 'Toronto, Canada', quote: 'My laptop is still on my old time zone.',
      evidence: [['Session IP', '192.0.2.47'], ['Device clock', 'UTC+08:00']],
      reference: [['192.0.2.74', 'Hangzhou · mainland China'], ['192.0.2.47', 'Toronto · Canada']],
      interview: [
        ['When did you set the clock?', 'During a trip last month.', 'Where are you working today?', 'Back at my Toronto office.'],
        ['Which device connected?', 'The laptop issued by my Toronto office.', 'Which network issued the receipt?', 'Toronto office broadband.']
      ],
      ban: false, reason: 'The session IP maps to Toronto. A manually set clock can keep the time zone from an earlier trip.'
    },
    {
      id: 'A-552', claim: 'Chengdu, mainland China', quote: 'I am working from home today.',
      evidence: [['Session IP', '198.51.100.52'], ['Device clock', 'UTC+08:00']],
      reference: [['198.51.100.25', 'Seoul · South Korea'], ['198.51.100.52', 'Chengdu · mainland China']],
      interview: [
        ['Which city is home?', 'Chengdu.', 'Did you travel today?', 'No. I was here all day.'],
        ['Is this your normal connection?', 'Yes, my home broadband.', 'Where was it installed?', 'At my flat in Chengdu.']
      ],
      ban: true, reason: 'The declared location and the session IP independently place this sign-in in Chengdu.'
    },
    {
      id: 'A-681', claim: 'Osaka, Japan', quote: 'I logged in from the branch office.',
      evidence: [['Session IP', '203.0.113.68'], ['Device clock', 'UTC+09:00']],
      reference: [['203.0.113.68', 'Osaka · Japan'], ['203.0.113.86', 'Dalian · mainland China']],
      interview: [
        ['Which branch was it?', 'Our Osaka branch.', 'Are you there all week?', 'Yes. My desk reservation runs through Friday.'],
        ['Who provided the connection?', 'The building reception.', 'What is on the access pass?', 'Osaka branch, visitor network.']
      ],
      ban: false, reason: 'The IP maps to Osaka and the device clock is consistent with that location.'
    }
  ],
  hard: [
    {
      id: 'B-102', claim: 'Cedar Vale, USA', quote: 'I walked to the Trader Joe’s two miles from my apartment just before signing in.',
      evidence: [['Verified session venue', 'Guest pass CV-71'], ['Account billing address', 'Cedar Vale']],
      reference: [['Cedar Vale store survey', 'Nearest Trader Joe’s · 26 mi'], ['Guest pass CV-17', 'Cedar Vale · USA'], ['Guest pass CV-71', 'Chengdu · mainland China']],
      interview: [
        ['Which grocery store was it?', 'Trader Joe’s. I remember the sign.', 'How far did you walk?', 'About two miles each way.'],
        ['Which guest pass did you scan?', 'CV-71, from the coworking desk.', 'Was that for this login?', 'Yes. I scanned it just before opening the app.']
      ],
      ban: true, reason: 'The 26-mile directory entry contradicts the two-mile walk. The decisive evidence is pass CV-71, which places this session in Chengdu.'
    },
    {
      id: 'B-244', claim: 'Cedar Vale, USA', quote: 'There is a Trader Joe’s a couple of miles down my road.',
      evidence: [['Verified session venue', 'Guest pass CV-17'], ['Account billing address', 'Cedar Vale']],
      reference: [['Cedar Vale store survey', 'Nearest Trader Joe’s · 26 mi'], ['Guest pass CV-71', 'Chengdu · mainland China'], ['Guest pass CV-17', 'Cedar Vale · USA']],
      interview: [
        ['What is on your grocery receipt?', 'The bag just says “Trader”.', 'Can you read the full shop name?', 'Trader Lane Market. I mixed up the names.'],
        ['Where did you scan the pass?', 'At my local coworking desk.', 'Can you read its number?', 'CV-17, the Cedar Vale guest pass.']
      ],
      ban: false, reason: 'The grocery story is wrong, but the verified pass is CV-17 in Cedar Vale. A mistaken store name does not establish a mainland China session.'
    },
    {
      id: 'B-315', claim: 'Westport, USA', quote: 'I used the Westport relay. You should see its name on the connection.',
      evidence: [['Current session', 'S-82 · relay W7'], ['Signed entry log', 'S-28 → dock 9; S-82 → dock 6']],
      reference: [['Relay W7', 'Exit gateway · Westport, USA'], ['Dock 9', 'Desk terminal · Westport, USA'], ['Dock 6', 'Desk terminal · Wuhan, mainland China']],
      interview: [
        ['What does W7 identify?', 'It is our team’s exit gateway.', 'Can other offices use it?', 'Yes. Staff at several sites share it.'],
        ['Which session was yours?', 'S-82. S-28 is from yesterday.', 'Which dock was on today’s receipt?', 'Dock 6, on the second line.']
      ],
      ban: true, reason: 'S-82 is the session under review. Its signed entry is dock 6 in Wuhan. W7 identifies the exit gateway, which several offices share.'
    },
    {
      id: 'B-469', claim: 'North Quay, UK', quote: 'I used a desk at the quay this morning, after yesterday’s trip.',
      evidence: [['Session under review', '08 Nov · 00:10 UTC'], ['Signed desk log (UTC)', '07 Nov 00:10 · K2 / 08 Nov 00:10 · K8']],
      reference: [['K2', 'Branch desk · Shanghai, mainland China'], ['K8', 'Branch desk · North Quay, UK']],
      interview: [
        ['Are both entries yours?', 'Yes. I used one desk on each day.', 'Which visit was most recent?', 'North Quay was the second visit.'],
        ['How are those clocks set?', 'Both logs use UTC.', 'What date is on today’s receipt?', '08 November, just after midnight.']
      ],
      ban: false, reason: 'Match both the date and time. The 08 November session used K8 in the UK. K2 was the previous day.'
    },
    {
      id: 'B-578', claim: 'Bay Park, USA', quote: 'My login receipt says Bay Park Annex. That is the campus name.',
      evidence: [['Signed login receipt', 'Bay Park Annex · terminal A-12'], ['Asset label', 'Issued by Bay Park HQ']],
      reference: [['Bay Park HQ · H series', 'Boston · USA'], ['Bay Park Annex · A-01–A-09', 'Boston · USA'], ['Bay Park Annex · A-10–A-19', 'Suzhou · mainland China']],
      interview: [
        ['Which building were you in?', 'The annex, beside the station.', 'What number was on the terminal?', 'A-12. The number is on the login receipt.'],
        ['Where did the laptop come from?', 'Headquarters issued it.', 'Does it stay at headquarters?', 'No, we take it to the annex when we travel.']
      ],
      ban: true, reason: 'Both campuses use the annex name. Terminal A-12 falls in the Suzhou range. The issuing office on the asset label identifies the laptop’s owner.'
    },
    {
      id: 'B-637', claim: 'Harbor Point, USA', quote: 'I signed in on the terminal at the harbor. The receipt time looks odd.',
      evidence: [['Reviewed sign-in', '14:00 UTC · terminal token P4'], ['Signed terminal log (local time)', 'P4 · 06:00 at H / P4 · 21:00 at M']],
      reference: [['H · UTC−08:00', 'Harbor Point · USA'], ['M · UTC+08:00', 'Marina office · mainland China']],
      interview: [
        ['Which clock looks odd?', 'The sign-in page shows 14:00.', 'What time was it at your desk?', 'Six in the morning. I was on the early shift.'],
        ['Are token numbers unique?', 'Only within each office.', 'How do you match entries across sites?', 'Match the token and convert the local time to UTC.']
      ],
      ban: false, reason: '06:00 at H converts to 14:00 UTC. The 21:00 entry at M converts to 13:00 UTC, an hour too early.'
    }
  ]
};
