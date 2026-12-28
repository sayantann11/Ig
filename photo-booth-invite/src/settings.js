// Everything that changes from one wedding (or cafe) to the next.
export default {
  first: 'Naina', second: 'Rohan',
  line: 'are getting married',
  when: 'Sat 20 Feb 2027',
  where: 'Neem Bagh, Jaipur',

  // Milliseconds. "tick" is one number of the 3-2-1 before each photo, "rest" the pause after a photo.
  countdown: { tick: 800, rest: 900 },
  paperCut: true,      // cut the guest out in paper; false keeps the plain photo
  couplePeeks: true,   // the couple pops up in the guest's second photo

  functions: [
    { name: 'Mehendi', day: 'Thu 18 Feb', time: '4 PM', note: 'Come with free hands', start: '20270218T160000', end: '20270218T200000' },
    { name: 'Haldi', day: 'Fri 19 Feb', time: '10 AM', note: "Wear yellow you don't mind staining", start: '20270219T100000', end: '20270219T130000' },
    { name: 'Sangeet', day: 'Fri 19 Feb', time: '7 PM', note: 'Bring one dance step', start: '20270219T190000', end: '20270219T233000' },
    { name: 'Wedding', day: 'Sat 20 Feb', time: '5 PM', note: 'Baraat at 5, dinner from 8', start: '20270220T170000', end: '20270220T233000' }
  ],
  mapLink: 'https://www.google.com/maps/search/?api=1&query=Jaipur%2C%20Rajasthan',
  placeNote: 'Garden gate is on the lake road. Parking is inside.',
  whatsapp: '',        // the couple's number with country code; empty lets the guest pick a chat
  replyBy: '31 January',
  footer: 'Naina and Rohan are made up. This is a demo by @build_withsayantan.'
}
