import { FedaPay, Transaction } from 'fedapay';

if (!process.env.FEDAPAY_SECRET_KEY) {
  throw new Error('FEDAPAY_SECRET_KEY manquante dans .env');
}

FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY);
FedaPay.setEnvironment(process.env.FEDAPAY_ENV === 'live' ? 'live' : 'sandbox');

export { Transaction };