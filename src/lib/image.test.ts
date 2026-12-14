import { fitWithin } from './image'

test('fits 4000x3000 into 1600 long edge', () => {
  expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 })
})
test('portrait', () => {
  expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 })
})
test('small images are not upscaled', () => {
  expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 })
})
