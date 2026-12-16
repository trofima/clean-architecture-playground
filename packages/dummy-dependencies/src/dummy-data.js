// The data behind the dummy dependencies: plain records, free of core,
// so apps that do not use core can serve the same data.

const users = [
  {id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48'},
  {id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'},
  {id: '3', name: 'Chvjak Pjak', billingAddress: 'Ukraine, Luhansk, Naberezhna Ave, 15'},
  {id: '4', name: 'Bzdjukh Shmyrk', billingAddress: 'Ukraine, Simferopol, Vyshneva St, 7'},
  {id: '5', name: 'Hlypa Zhmykh', billingAddress: 'Ukraine, Melitopol, Sonyachna St, 23'},
  {id: '6', name: 'Krjak Pupyrchyk', billingAddress: 'Ukraine, Mariupol, Morska Ave, 102'},
  {id: '7', name: 'Shpundjyk Bulkin', billingAddress: 'Ukraine, Kherson, Dniprovska St, 5'},
  {id: '8', name: 'Zhuzha Tryndets', billingAddress: 'Ukraine, Horlivka, Kashtanova St, 31'},
  {id: '9', name: 'Pshyk Mymrenko', billingAddress: 'Ukraine, Yalta, Prymorska St, 12'},
  {id: '10', name: 'Hrjuk Kvachenko', billingAddress: 'Ukraine, Berdiansk, Kurortna St, 66'},
]

const day = 24 * 60 * 60 * 1000

const generateOrder = (index) => {
  const user = users[index % users.length]
  const createdDate = new Date(Date.UTC(2023, 0, 1) + index * 7 * day + (index * 37 % 24) * 60 * 60 * 1000)
  return {
    id: String(index + 1),
    createdDate: createdDate.toISOString(),
    updatedDate: new Date(createdDate.getTime() + (index % 9 + 1) * day).toISOString(),
    user: user.id,
    sum: Number(((index + 1) * 7919 % 100000 / 100).toFixed(2)),
    paymentStatus: index % 3 === 0 ? 'unpaid' : 'paid',
    fulfillmentStatus: index % 4 === 0 ? 'pending' : 'fulfilled',
    shippingAddress: user.billingAddress,
  }
}

export const dummyData = {
  orders: Array.from({length: 103}, (_, index) => generateOrder(index)),
  users,
}
