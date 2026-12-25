import { FedaPay, Transaction } from 'fedapay';

FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY!);
FedaPay.setEnvironment('sandbox');

(async () => {
  const transaction = await Transaction.create({
    description: 'Test eatinCotonou',
    amount: 1000,
    currency: { iso: 'XOF' },
    callback_url: 'http://localhost:3000/',
    customer: {
      firstname: 'Test',
      lastname: 'Client',
      email: 'test@eatincotonou.com',
    },
  });

  const token = await transaction.generateToken();
  console.log('URL de paiement :', token.url);
})();