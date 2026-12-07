import assert from 'node:assert/strict';
import test from 'node:test';
import authRoutes from './auth.js';

const registerHandler = authRoutes.stack
  .find((layer) => layer.route?.path === '/register')
  .route.stack[0].handle;

for (const acceptedLegalTerms of [undefined, false]) {
  test(`recusa cadastro sem aceite legal (${String(acceptedLegalTerms)})`, async () => {
    const req = {
      body: {
        name: 'Pessoa Exemplo',
        email: 'pessoa@example.com',
        password: 'SenhaForte123',
        role: 'CLIENTE',
        ...(acceptedLegalTerms === undefined ? {} : { acceptedLegalTerms })
      }
    };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      }
    };

    await registerHandler(req, res, (error) => { throw error; });

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /aceite os Termos de Uso e a Política de Privacidade/);
  });
}
