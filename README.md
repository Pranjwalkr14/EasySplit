# EasySplit
EasySplit is a web app that helps roommates, hostel mates, and friends share everyday costs fairly. Instead of tracking who paid for groceries, electricity, or Wi-Fi on paper or in a chat group, users add the expenses and the app works out who owes whom and how much.

How it works
Members: Add up to 10 people. A member who appears in any expense or payment cannot be removed, so records stay consistent.
Add Expense: Enter a description and amount, choose who paid, and tick the people sharing the cost. Not every expense has to be split among everyone, such as a pizza night for only three of four roommates.
Expenses: View all expenses in a table and delete any of them.
Balances: See what each person paid, their share, and the net balance (paid minus share). Green means they get money back, and red means they owe money.
Settle Up: The app calculates a short list of payments that clears all debts. It matches the biggest debts with the biggest credits first, which keeps the number of transactions low.
Record a Payment: When someone pays back, record it manually or tap "Mark as paid" on a due amount. Balances and dues update automatically, and a payment history is kept.

Other features
Data is saved in the browser's localStorage, so it persists after a refresh with no backend or login.
"Load demo data" fills in sample members and expenses so you can try the app quickly, and "Reset all" clears everything.
Input validation covers name length, duplicate names, positive amounts, and the requirement to select at least one person to split with.
The layout is responsive and works on mobile screens.
