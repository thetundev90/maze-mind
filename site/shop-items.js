// What the iPhone app sells. Apple holds the real prices. Each id is a product in App Store Connect: the bundle id, a dot, then this id.
window.SHOP = {
  help: { one: 'extra life', many: 'extra lives', start: 3 },   // start: how many a new player has
  plus: 'free with Plus',
  items: [
    { id: 'plus', once: true, name: 'Maze Mind Plus', note: 'One time. No banner or full-screen ads, and a free extra life every run.' },
    { id: 'five', give: 5, name: '5 extra lives', note: 'The pack got you? Start the same night again and keep your score. Once per run.' },
    { id: 'twenty', give: 20, name: '20 extra lives', note: 'The same, for longer.' }
  ]
};
