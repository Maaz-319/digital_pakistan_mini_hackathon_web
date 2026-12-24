/** Common Pakistani names put together by a formula. They are invented people: any match with a real person is by chance. */
const FIRST = ['Ahsan', 'Zainab', 'Fahad', 'Maryam', 'Usman', 'Hira', 'Danish', 'Sadia', 'Kamran', 'Nida', 'Faisal', 'Rabia', 'Adeel', 'Mehwish', 'Waqas', 'Iqra', 'Tariq', 'Saima', 'Junaid', 'Amna', 'Shahzad', 'Kiran', 'Noman', 'Farah', 'Rizwan', 'Anum', 'Salman', 'Bushra', 'Asad', 'Uzma', 'Hamid'];
const LAST = ['Qureshi', 'Siddiqui', 'Ahmed', 'Raza', 'Butt', 'Chaudhry', 'Malik', 'Hussain', 'Javed', 'Iqbal', 'Farooq', 'Nadeem', 'Aslam', 'Rashid', 'Mirza', 'Ansari', 'Shaikh', 'Baig', 'Saeed', 'Mehmood'];
/** Well-known people whose names the formula could produce. */
const PUBLIC = new Set(['Faisal Qureshi', 'Fahad Mirza', 'Salman Iqbal', 'Salman Butt', 'Junaid Iqbal', 'Rabia Butt', 'Amna Malik', 'Asad Malik', 'Hira Ahmed', 'Kamran Rashid', 'Usman Mirza', 'Tariq Mehmood', 'Adeel Hussain', 'Kiran Malik', 'Faisal Iqbal', 'Rizwan Ahmed', 'Tariq Malik']);

export function* residentNames(): Generator<string> {
  for (let n = 0; n < FIRST.length * LAST.length; n++) {
    const name = `${FIRST[n % FIRST.length]} ${LAST[(n * 7) % LAST.length]}`;
    if (!PUBLIC.has(name)) yield name;
  }
}
/** The accounts people can sign in to. The same names are on the sign-in page. */
export const CITIZEN_NAMES = { ayesha: 'Ayesha Nadeem', bilal: 'Bilal Ahmed', sana: 'Sana Aslam', hamza: 'Hamza Raza' };
export const OFFICER_NAMES: Record<string, string> = { sanitation: 'Naveed Aslam', roads: 'Shazia Anwar', lighting: 'Imtiaz Hussain', sewerage: 'Tahir Saeed', water: 'Rubina Saeed', property: 'Kashif Rehman' };
export const ADMIN_NAME = 'Farhan Qureshi';
