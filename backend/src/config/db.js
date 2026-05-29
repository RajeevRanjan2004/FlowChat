import dns from 'dns';
import mongoose from 'mongoose';

const connectOptions = { serverSelectionTimeoutMS: 15000 };

/** Node on Windows often cannot resolve mongodb+srv; use system DNS servers. */
async function resolveSrvUri(srvUri) {
  const match = srvUri.match(/^mongodb\+srv:\/\/([^/]+)@([^/?]+)(?:\/([^?]*))?(?:\?(.*))?$/);
  if (!match) throw new Error('Invalid mongodb+srv URI');

  const [, credentials, host, dbName = 'chatflow', query = ''] = match;
  const resolveSrv = dns.promises.resolveSrv.bind(dns.promises);

  let records;
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    records = await resolveSrv(`_mongodb._tcp.${host}`);
  } catch {
    records = await resolveSrv(`_mongodb._tcp.${host}`);
  }

  const hosts = records.map((r) => `${r.name}:${r.port}`).join(',');
  const params = new URLSearchParams(query);
  if (!params.has('ssl')) params.set('ssl', 'true');
  if (!params.has('authSource')) params.set('authSource', 'admin');
  if (!params.has('retryWrites')) params.set('retryWrites', 'true');
  if (!params.has('w')) params.set('w', 'majority');

  return `mongodb://${credentials}@${hosts}/${dbName}?${params.toString()}`;
}

export const connectDB = async () => {
  const directUri = process.env.MONGODB_URI_DIRECT;
  let uri = directUri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatflow';

  if (directUri) {
    await mongoose.connect(uri, connectOptions);
    console.log('MongoDB connected');
    return;
  }

  if (!uri.startsWith('mongodb+srv://')) {
    await mongoose.connect(uri, connectOptions);
    console.log('MongoDB connected');
    return;
  }

  try {
    await mongoose.connect(uri, connectOptions);
    console.log('MongoDB connected');
    return;
  } catch (err) {
    const srvFailed =
      err.message?.includes('querySrv') || err.message?.includes('ECONNREFUSED');
    if (!srvFailed) throw err;
    console.warn('mongodb+srv failed — connecting via direct host list...');
  }

  uri = await resolveSrvUri(uri);
  await mongoose.connect(uri, connectOptions);
  console.log('MongoDB connected');
};
