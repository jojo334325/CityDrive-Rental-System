'use strict';
// Load Node.js's built-in readline; its async iterator buffers incoming lines so none are lost.
const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); const lineIterator = rl[Symbol.asyncIterator]();
// Store vehicle names and daily rental prices in one lookup array.
const VEHICLES = [
  { name: 'Small Car', pricePerDay: 45 }, { name: 'Sedan', pricePerDay: 60 }, { name: 'SUV', pricePerDay: 85 },
  { name: 'Luxury Car', pricePerDay: 120 }, { name: 'Van', pricePerDay: 100 },
];
// Store optional services and their flat, once-per-rental prices.
const SERVICES = [
  { name: 'GPS Navigation', price: 10 }, { name: 'Child Seat', price: 8 }, { name: 'Insurance', price: 15 },
];
// Discount rule: $30 off when the vehicle-only subtotal is $300 or more.
const DISCOUNT_THRESHOLD = 300, DISCOUNT_AMOUNT = 30;
// Format whole-dollar amounts without ".00" and other amounts with two decimal places.
function formatCurrency(amount) {
  const roundedAmount = Math.round((amount + Number.EPSILON) * 100) / 100;
  return Number.isInteger(roundedAmount) ? `$${roundedAmount}` : `$${roundedAmount.toFixed(2)}`;
}
// Print a prompt, wait for the next buffered line, trim it, and reject an early end of input.
async function ask(promptText) {
  process.stdout.write(promptText);
  const { value, done } = await lineIterator.next();
  if (done) throw new Error('Input ended before all questions were answered.');
  return value.trim();
}
// Repeat until a whole number in the inclusive range [min, max] is entered.
async function askWholeNumber(promptText, errorMessage, min = 0, max = Number.MAX_SAFE_INTEGER) {
  while (true) {
    const rawAnswer = await ask(promptText), value = Number(rawAnswer);
    if (/^\d+$/.test(rawAnswer) && Number.isSafeInteger(value) && value >= min && value <= max) return value;
    console.log(errorMessage);
  }
}
// Compute every vehicle line (quantity x daily price x days) and the vehicle-only subtotal.
function calculateVehicleCosts(quantities, rentalDays) {
  const vehicleLines = []; let vehicleRentalTotal = 0;
  for (let i = 0; i < VEHICLES.length; i++) {
    const vehicle = VEHICLES[i], lineTotal = quantities[i] * vehicle.pricePerDay * rentalDays;
    vehicleLines.push({ name: vehicle.name, quantity: quantities[i], pricePerDay: vehicle.pricePerDay, rentalDays, lineTotal }); vehicleRentalTotal += lineTotal;
  }
  return { vehicleLines, vehicleRentalTotal };
}
// Add each selected service's flat price once; unselected services cost and display $0.
function calculateServiceCosts(choices) {
  const serviceLines = []; let additionalServicesTotal = 0;
  for (let i = 0; i < SERVICES.length; i++) {
    const service = SERVICES[i], cost = choices[i] ? service.price : 0;
    serviceLines.push({ name: service.name, cost }); additionalServicesTotal += cost;
  }
  return { serviceLines, additionalServicesTotal };
}
// Use if/else to apply the discount only to the vehicle subtotal before optional services.
function calculateDiscount(vehicleRentalTotal) {
  if (vehicleRentalTotal >= DISCOUNT_THRESHOLD) return DISCOUNT_AMOUNT;
  else return 0;
}
// Re-ask after invalid or insufficient payment; each new amount must cover the full final amount.
async function collectPayment(finalAmount) {
  while (true) {
    const rawAnswer = await ask('Enter payment amount: $'), payment = Number(rawAnswer);
    if (!/^\d+(\.\d{1,2})?$/.test(rawAnswer) || !Number.isFinite(payment)) console.log('Invalid payment amount. Please enter a number of 0 or more with no more than two decimal places.');
    else if (payment >= finalAmount) return payment;
    else console.log(`Insufficient payment. ${formatCurrency(payment)} is less than the final amount of ${formatCurrency(finalAmount)}.\nPlease enter another payment amount.`);
  }
}
// Display every vehicle and service line and all charges before requesting payment.
function displayCharges({ vehicleLines, serviceLines, vehicleRentalTotal, additionalServicesTotal, discount, finalAmount }) {
  console.log('\n===== CITYDRIVE RENTAL RECEIPT =====');
  for (const line of vehicleLines) console.log(`${line.name}: ${line.quantity} x ${formatCurrency(line.pricePerDay)} x ${line.rentalDays} ${line.rentalDays === 1 ? 'day' : 'days'} = ${formatCurrency(line.lineTotal)}`);
  console.log('\nAdditional Services:');
  for (const service of serviceLines) console.log(`${service.name}: ${formatCurrency(service.cost)}`);
  console.log(`\n-----------------------------------\nVehicle rental total: ${formatCurrency(vehicleRentalTotal)}\nAdditional services: ${formatCurrency(additionalServicesTotal)}\nDiscount: ${formatCurrency(discount)}\nFinal amount: ${formatCurrency(finalAmount)}\n-----------------------------------\n`);
}
// Run the complete booking flow and always close readline when finished.
async function main() {
  try {
    console.log('Welcome to CityDrive Car Rental!\n');
    // Input: five vehicle quantities, positive rental days, then each service choice (1=Yes, 0=No).
    const vehicleQuantities = [];
    for (const vehicle of VEHICLES) vehicleQuantities.push(await askWholeNumber(`How many ${vehicle.name}s? `, `Invalid input. ${vehicle.name} quantity must be a whole number of 0 or more.`));
    const rentalDays = await askWholeNumber('How many days do you want to rent? ', 'Invalid input. Rental days must be a whole number greater than 0.', 1);
    console.log('');
    const serviceChoices = [];
    for (const service of SERVICES) serviceChoices.push((await askWholeNumber(`Do you want ${service.name}? (1=Yes, 0=No): `, 'Invalid input. Please enter 1 for Yes or 0 for No.', 0, 1)) === 1);
    // Process: vehicle costs, services, discount, final amount, payment loop, then change.
    const { vehicleLines, vehicleRentalTotal } = calculateVehicleCosts(vehicleQuantities, rentalDays);
    const { serviceLines, additionalServicesTotal } = calculateServiceCosts(serviceChoices);
    const discount = calculateDiscount(vehicleRentalTotal), finalAmount = vehicleRentalTotal + additionalServicesTotal - discount;
    displayCharges({ vehicleLines, serviceLines, vehicleRentalTotal, additionalServicesTotal, discount, finalAmount });
    const payment = await collectPayment(finalAmount), change = Math.round((payment - finalAmount) * 100) / 100;
    // Output: acknowledge the accepted payment, show exact change, and thank the customer.
    console.log(`Payment received: ${formatCurrency(payment)}\nChange: ${formatCurrency(change)}\n\nThank you for choosing CityDrive!`);
  } finally { rl.close(); }
}
// Start the program and report an unexpected failure with a non-zero exit code.
main().catch((error) => { console.error(`An unexpected error occurred: ${error.message}`); process.exitCode = 1; });