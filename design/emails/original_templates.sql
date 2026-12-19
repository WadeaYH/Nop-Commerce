-- Original nopCommerce email templates, saved before the restyle. Run this file to undo it.
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Back in stock notification', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Customer.FullName%,
<br />
Product <a target="_blank" href="%BackInStockSubscription.ProductUrl%">%BackInStockSubscription.ProductName%</a> is in stock.
</p>
' WHERE Id = 2;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Email validation', Body = N'<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
To activate your account <a href="%Customer.AccountActivationURL%">click here</a>.
<br />
<br />
%Store.Name%
' WHERE Id = 3;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Email validation', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Customer.FullName%!
<br />
To validate your new email address <a href="%Customer.EmailRevalidationURL%">click here</a>.
<br />
<br />
%Store.Name%
</p>
' WHERE Id = 4;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Password recovery', Body = N'<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
To change your password <a href="%Customer.PasswordRecoveryURL%">click here</a>.
<br />
<br />
%Store.Name%
' WHERE Id = 6;
UPDATE MessageTemplate SET Subject = N'Welcome to %Store.Name%', Body = N'We welcome you to <a href="%Store.URL%"> %Store.Name%</a>.
<br />
<br />
You can now take part in the various services we have to offer you. Some of these services include:
<br />
<br />
Permanent Cart - Any products added to your online cart remain there until you remove them, or check them out.
<br />
Address Book - We can now deliver your products to another address other than yours! This is perfect to send birthday gifts direct to the birthday-person themselves.
<br />
Order History - View your history of purchases that you have made with us.
<br />
Products Reviews - Share your opinions on products with our other customers.
<br />
<br />
For help with any of our online services, please email the store-owner: <a href="mailto:%Store.Email%">%Store.Email%</a>.
<br />
<br />
Note: This email address was provided on our registration page. If you own the email and did not register on our site, please send an email to <a href="mailto:%Store.Email%">%Store.Email%</a>.
' WHERE Id = 7;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Subscription activation message.', Body = N'<p>
<a href="%NewsLetterSubscription.ActivationUrl%">Click here to confirm your subscription to our list.</a>
</p>
<p>
If you received this email by mistake, simply delete it.
</p>
' WHERE Id = 14;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Subscription deactivation message.', Body = N'<p>
<a href="%NewsLetterSubscription.DeactivationUrl%">Click here to unsubscribe from our newsletter.</a>
</p>
<p>
If you received this email by mistake, simply delete it.
</p>
' WHERE Id = 15;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Your order cancelled', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Order.CustomerFullName%,
<br />
Your order has been cancelled. Below is the summary of the order.
<br />
<br />
Order Number: %Order.OrderNumber%
<br />
Order Details: <a target="_blank" href="%Order.OrderURLForCustomer%">%Order.OrderURLForCustomer%</a>
<br />
Date Ordered: %Order.CreatedOn%
<br />
<br />
<br />
<br />
Billing Address
<br />
%Order.BillingFirstName% %Order.BillingLastName%
<br />
%Order.BillingAddress1%
<br />
%Order.BillingAddress2%
<br />
%Order.BillingCity% %Order.BillingZipPostalCode%
<br />
%Order.BillingStateProvince% %Order.BillingCountry%
<br />
<br />
<br />
<br />
%if (%Order.Shippable%) Shipping Address
<br />
%Order.ShippingFirstName% %Order.ShippingLastName%
<br />
%Order.ShippingAddress1%
<br />
%Order.ShippingAddress2%
<br />
%Order.ShippingCity% %Order.ShippingZipPostalCode%
<br />
%Order.ShippingStateProvince% %Order.ShippingCountry%
<br />
<br />
Shipping Method: %Order.ShippingMethod%
<br />
<br />
 endif% %Order.Product(s)%
</p>
' WHERE Id = 17;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Your order completed', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Order.CustomerFullName%,
<br />
Your order has been completed. Below is the summary of the order.
<br />
<br />
Order Number: %Order.OrderNumber%
<br />
Order Details: <a target="_blank" href="%Order.OrderURLForCustomer%">%Order.OrderURLForCustomer%</a>
<br />
Date Ordered: %Order.CreatedOn%
<br />
<br />
<br />
<br />
Billing Address
<br />
%Order.BillingFirstName% %Order.BillingLastName%
<br />
%Order.BillingAddress1%
<br />
%Order.BillingAddress2%
<br />
%Order.BillingCity% %Order.BillingZipPostalCode%
<br />
%Order.BillingStateProvince% %Order.BillingCountry%
<br />
<br />
<br />
<br />
%if (%Order.Shippable%) Shipping Address
<br />
%Order.ShippingFirstName% %Order.ShippingLastName%
<br />
%Order.ShippingAddress1%
<br />
%Order.ShippingAddress2%
<br />
%Order.ShippingCity% %Order.ShippingZipPostalCode%
<br />
%Order.ShippingStateProvince% %Order.ShippingCountry%
<br />
<br />
Shipping Method: %Order.ShippingMethod%
<br />
<br />
 endif% %Order.Product(s)%
</p>
' WHERE Id = 21;
UPDATE MessageTemplate SET Subject = N'Order receipt from %Store.Name%.', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Order.CustomerFullName%,
<br />
Thanks for buying from <a href="%Store.URL%">%Store.Name%</a>. Below is the summary of the order.
<br />
<br />
Order Number: %Order.OrderNumber%
<br />
Order Details: <a target="_blank" href="%Order.OrderURLForCustomer%">%Order.OrderURLForCustomer%</a>
<br />
Date Ordered: %Order.CreatedOn%
<br />
<br />
<br />
<br />
Billing Address
<br />
%Order.BillingFirstName% %Order.BillingLastName%
<br />
%Order.BillingAddress1%
<br />
%Order.BillingAddress2%
<br />
%Order.BillingCity% %Order.BillingZipPostalCode%
<br />
%Order.BillingStateProvince% %Order.BillingCountry%
<br />
<br />
<br />
<br />
%if (%Order.Shippable%) Shipping Address
<br />
%Order.ShippingFirstName% %Order.ShippingLastName%
<br />
%Order.ShippingAddress1%
<br />
%Order.ShippingAddress2%
<br />
%Order.ShippingCity% %Order.ShippingZipPostalCode%
<br />
%Order.ShippingStateProvince% %Order.ShippingCountry%
<br />
<br />
Shipping Method: %Order.ShippingMethod%
<br />
<br />
 endif% %Order.Product(s)%
</p>
' WHERE Id = 24;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. New order note has been added', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Customer.FullName%,
<br />
New order note has been added to your account:
<br />
"%Order.NewNoteText%".
<br />
<a target="_blank" href="%Order.OrderURLForCustomer%">%Order.OrderURLForCustomer%</a>
</p>
' WHERE Id = 37;
UPDATE MessageTemplate SET Subject = N'%Store.Name%. Order #%Order.OrderNumber% paid', Body = N'<p>
<a href="%Store.URL%">%Store.Name%</a>
<br />
<br />
Hello %Order.CustomerFullName%,
<br />
Thanks for buying from <a href="%Store.URL%">%Store.Name%</a>. Order #%Order.OrderNumber% has been just paid. Below is the summary of the order.
<br />
<br />
Order Number: %Order.OrderNumber%
<br />
Order Details: <a href="%Order.OrderURLForCustomer%" target="_blank">%Order.OrderURLForCustomer%</a>
<br />
Date Ordered: %Order.CreatedOn%
<br />
<br />
<br />
<br />
Billing Address
<br />
%Order.BillingFirstName% %Order.BillingLastName%
<br />
%Order.BillingAddress1%
<br />
%Order.BillingAddress2%
<br />
%Order.BillingCity% %Order.BillingZipPostalCode%
<br />
%Order.BillingStateProvince% %Order.BillingCountry%
<br />
<br />
<br />
<br />
%if (%Order.Shippable%) Shipping Address
<br />
%Order.ShippingFirstName% %Order.ShippingLastName%
<br />
%Order.ShippingAddress1%
<br />
%Order.ShippingAddress2%
<br />
%Order.ShippingCity% %Order.ShippingZipPostalCode%
<br />
%Order.ShippingStateProvince% %Order.ShippingCountry%
<br />
<br />
Shipping Method: %Order.ShippingMethod%
<br />
<br />
 endif% %Order.Product(s)%
</p>
' WHERE Id = 47;