"use strict";

// Import Node.js readline so questions can be asked in the terminal.
const readline = require("readline");
// Create one interface for reading answers and writing prompts.
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

// Store each vehicle and its daily rental price in an array of objects.
const menu = [
  { name: "Small Car", price: 45 },
  { name: "Sedan", price: 60 },
  { name: "SUV", price: 85 },
  { name: "Luxury Car", price: 120 },
  { name: "Van", price: 100 },
];

// Store each optional service and its one-off price.
const services = [
  { name: "GPS Navigation", price: 10 },
  { name: "Child Seat", price: 8 },
  { name: "Insurance", price: 15 },
];

// Calculate the discount from the vehicle subtotal only, before extra services.
function calculateDiscount(total) {
  // A vehicle subtotal of $300 or more qualifies for a fixed $30 discount.
  if (total >= 300) {
    return 30;
  }
  // Subtotal below $300 gets no discount.
  return 0;
}

// Keep asking for a whole number until the answer is valid.
function askWholeNumber(question, minimum, callback) {
  // Send one question to the terminal and wait for its answer.
  rl.question(question, (answer) => {
    // Remove extra spaces before checking the answer.
    const trimmed = answer.trim();
    // Convert the text answer into a number for validation and calculations.
    const value = Number(trimmed);
    // Require a non-empty whole number that is at least the supplied minimum.
    if (trimmed !== "" && Number.isInteger(value) && value >= minimum) {
      // Pass the valid number to the next step.
      callback(value);
    } else {
      // Explain the problem and repeat this same question.
      console.log(`Invalid input. Please enter a whole number that is at least ${minimum}.`);
      askWholeNumber(question, minimum, callback);
    }
  });
}

// Keep asking for an optional service until the customer enters 1 or 0.
function askService(service, callback) {
  // Include the service name and the accepted answers in the prompt.
  rl.question(`Do you want ${service.name}? (1=Yes, 0=No): `, (answer) => {
    // Remove spaces so the answer must be exactly "1" or "0".
    const choice = answer.trim();
    // Only 1 (yes) and 0 (no) are valid service choices.
    if (choice === "1" || choice === "0") {
      // Convert the valid text answer to a number for the cost calculation.
      callback(Number(choice));
    } else {
      // Explain the problem and ask about this same service again.
      console.log("Invalid input. Please enter 1 for Yes or 0 for No.");
      askService(service, callback);
    }
  });
}

// Print the itemised receipt and return the final amount that must be paid.
function printReceipt(name, quantities, rentalDays, serviceChoices) {
  // Track the total cost of all hired vehicles.
  let vehicleTotal = 0;
  // Track the total cost of all selected additional services.
  let serviceTotal = 0;

  // Print the receipt title and the customer's name.
  console.log("\n===== CITYDRIVE RENTAL RECEIPT =====");
  console.log(`Customer: ${name}`);

  // Loop through every vehicle so each charge appears on its own receipt line.
  for (let i = 0; i < menu.length; i++) {
    // Cost = quantity x daily price x number of rental days.
    const cost = menu[i].price * quantities[i] * rentalDays;
    // Add this vehicle's cost to the vehicle rental subtotal.
    vehicleTotal += cost;
    // Choose the correct singular or plural word for the rental period.
    const dayWord = rentalDays === 1 ? "day" : "days";
    // Show the quantity, daily price, rental period and line cost.
    console.log(`${menu[i].name}: ${quantities[i]} x $${menu[i].price} x ${rentalDays} ${dayWord} = $${cost.toFixed(2)}`);
  }

  // Print a heading for the optional services section.
  console.log("\nAdditional Services:");
  // Loop through every service so selected and unselected services are shown.
  for (let i = 0; i < services.length; i++) {
    // A service costs its price when chosen (1), otherwise its cost is zero (0).
    const cost = services[i].price * serviceChoices[i];
    // Add this service's cost to the additional services subtotal.
    serviceTotal += cost;
    // Display the service name and its cost with two decimal places.
    console.log(`${services[i].name}: $${cost.toFixed(2)}`);
  }

  // Apply the discount rule to the vehicle subtotal only.
  const discount = calculateDiscount(vehicleTotal);
  // Final amount = vehicles + services - discount.
  const finalAmount = vehicleTotal + serviceTotal - discount;

  // Print a separator before the summary amounts.
  console.log("\n-----------------------------------");
  // Show the vehicle subtotal, service subtotal, discount and amount payable.
  console.log(`Vehicle rental total: $${vehicleTotal.toFixed(2)}`);
  console.log(`Additional services: $${serviceTotal.toFixed(2)}`);
  console.log(`Discount: $${discount.toFixed(2)}`);
  console.log(`Final amount: $${finalAmount.toFixed(2)}`);
  // Print a closing separator for the summary section.
  console.log("-----------------------------------");

  // Return the amount due so the payment step can validate it.
  return finalAmount;
}

// Ask for payment and keep asking until the full final amount is received.
function askForPayment(finalAmount, callback) {
  // The dollar sign in the prompt is already printed for the customer.
  rl.question("Enter payment amount: $", (answer) => {
    // Remove spaces and round the payment to the nearest cent.
    const payment = Math.round(Number(answer.trim()) * 100) / 100;

    // Reject an empty, non-numeric, infinite or negative payment.
    if (answer.trim() === "" || !Number.isFinite(payment) || payment < 0) {
      console.log("Invalid payment amount. Please enter a non-negative number, for example 400 or 400.50.");
      // Repeat the payment question without moving on.
      askForPayment(finalAmount, callback);
      return;
    }

    // The customer must pay at least the full final amount.
    if (payment < finalAmount) {
      console.log(`Insufficient payment. Please pay the full final amount of $${finalAmount.toFixed(2)}.`);
      // Ask again and do not close the interface until payment is sufficient.
      askForPayment(finalAmount, callback);
      return;
    }

    // Pass the accepted payment to the receipt-completion step.
    callback(payment);
  });
}

// Greet the customer before asking the first question.
console.log("Welcome to CityDrive Car Rental!");

// Ask for the customer's name so it can appear on the receipt.
rl.question("What is your name? ", (name) => {
  // Remove surrounding spaces and use "Guest" if no name was entered.
  const customerName = name.trim() || "Guest";

  // Ask for the quantity of each vehicle; zero means the vehicle is not needed.
  askWholeNumber("How many Small Cars? ", 0, (smallCars) => {
    askWholeNumber("How many Sedans? ", 0, (sedans) => {
      askWholeNumber("How many SUVs? ", 0, (suvs) => {
        askWholeNumber("How many Luxury Cars? ", 0, (luxuryCars) => {
          askWholeNumber("How many Vans? ", 0, (vans) => {
            // Add a blank line so the next group of questions is easy to read.
            console.log("");
            // Rental days must be a whole number of at least one.
            askWholeNumber("How many days do you want to rent? ", 1, (rentalDays) => {
              // Add another blank line before the optional service questions.
              console.log("");
              // Ask whether the customer wants each optional service.
              askService(services[0], (gpsChoice) => {
                askService(services[1], (childSeatChoice) => {
                  askService(services[2], (insuranceChoice) => {
                    // Store the five vehicle quantities in the same order as menu.
                    const quantities = [smallCars, sedans, suvs, luxuryCars, vans];
                    // Store the three service choices in the same order as services.
                    const serviceChoices = [gpsChoice, childSeatChoice, insuranceChoice];
                    // Print the receipt and capture the final amount that is due.
                    const finalAmount = printReceipt(customerName, quantities, rentalDays, serviceChoices);

                    // Continue only when the customer has paid the full final amount.
                    askForPayment(finalAmount, (payment) => {
                      // Show the accepted payment with two decimal places.
                      console.log(`Payment received: $${payment.toFixed(2)}`);
                      // Calculate change in cents to avoid floating-point rounding errors.
                      const change = Math.round((payment - finalAmount) * 100) / 100;
                      // Display the change and a closing thank-you message.
                      console.log(`Change: $${change.toFixed(2)}`);
                      console.log("\nThank you for choosing CityDrive!");
                      // Close readline now that the receipt and payment are complete.
                      rl.close();
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
  });
});
