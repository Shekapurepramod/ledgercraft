export const SAMPLE_UPI_CSV = `Date,Narration,Debit,Credit,Mode,CategoryHint
26/12/2026,UPI/ZOMATO/ORDER-89412,685.00,,UPI,
25/12/2026,NEFT/ACME TECH PUNE/INV-204,,68500.00,NEFT,Revenue
24/12/2026,POS/AWS INDIA CLOUD SERVICES,11420.50,,CARD,
23/12/2026,UPI/MSEDCL ELECTRICITY PUNE,4290.00,,UPI,
22/12/2026,UPI/SWIGGY INSTAMART/44129,1240.00,,UPI,
21/12/2026,IMPS/GOOGLE WORKSPACE INDIA,2890.00,,IMPS,
20/12/2026,UPI/HPCL FUEL STATION BANER,2650.00,,UPI,
19/12/2026,UPI/AIRTEL FIBER BROADBAND,1768.82,,UPI,
18/12/2026,UPI/ZOMATO/ORDER-89412,685.00,,UPI,
18/12/2026,UPI/ZOMATO/ORDER-89412,685.00,,UPI,
17/12/2026,NEFT/BAD ROW MISSING AMOUNT,,,NEFT,
99/99/2026,INVALID DATE TEST,500.00,,UPI,
15/12/2026,UPI/LINKEDIN ADS CAMPAIGN,9450.00,,CARD,Marketing
14/12/2026,CARD/STAPLES OFFICE MART,3180.00,,CARD,
12/12/2026,UPI/APOLLO PHARMACY KOTHRUD,845.00,,UPI,
10/12/2026,NEFT/GST CHALLAN Q3,14200.00,,BANK,Taxes & GST
08/12/2026,UPI/NOTION LABS INC,1620.00,,CARD,
05/12/2026,IMPS/FREELANCE UI CONTRACTOR,22000.00,,IMPS,Salary
02/12/2026,UPI/BLUE TOKAI COFFEE,490.00,,UPI,`;

export const SAMPLE_SME_JSON = JSON.stringify(
  [
    {
      txn_date: '2026-12-26',
      vendor: 'Vercel Pro Hosting',
      memo: 'Monthly web platform deployment',
      amt: '-1680.00',
      channel: 'CARD',
      gst_applicable: 'true'
    },
    {
      txn_date: '2026-12-23',
      vendor: 'Sahyadri Diagnostics Pune',
      memo: 'Annual team health checkup',
      amt: '-5600.00',
      channel: 'UPI',
      gst_applicable: 'false'
    },
    {
      txn_date: '2026-12-20',
      vendor: 'Deccan Analytics Client',
      memo: 'Milestone 3 invoice settlement',
      amt: '92000.00',
      channel: 'NEFT',
      gst_applicable: 'true'
    },
    {
      txn_date: '2026-12-18',
      vendor: 'Figma Organization',
      memo: 'Design seat renewal',
      amt: '-3950.00',
      channel: 'CARD',
      gst_applicable: 'true'
    },
    {
      txn_date: '2026-12-15',
      vendor: 'IndiGo Airlines',
      memo: 'PNQ-BLR client sprint travel',
      amt: '-6840.00',
      channel: 'CARD',
      gst_applicable: 'true'
    },
    {
      txn_date: '2026-12-11',
      vendor: 'Corrupted JSON Entry',
      memo: 'Negative test row missing amount',
      amt: 'NaN',
      channel: 'BANK',
      gst_applicable: 'false'
    }
  ],
  null,
  2
);
