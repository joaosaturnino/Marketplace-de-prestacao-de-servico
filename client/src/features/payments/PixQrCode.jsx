import { CheckCircle2, Copy } from 'lucide-react';
import { useState } from 'react';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function PixQrCode({ payment, compact = false }) {
  const [copyState, setCopyState] = useState('idle');
  const method = payment.method || payment.payment_method;
  const provider = payment.provider || payment.payment_provider;
  const status = payment.status || payment.payment_status;
  const qrBase64 = String(payment.pix_qr_base64 || '').trim();
  const amount = Number(payment.amount ?? payment.total_amount ?? 0);

  if (method !== 'PIX' || status === 'PAGO' || (!qrBase64 && provider !== 'DEMO')) return null;

  async function copyPixCode() {
    if (!payment.pix_qr_payload) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payment.pix_qr_payload);
      } else {
        const input = document.createElement('textarea');
        input.value = payment.pix_qr_payload;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        let copied;
        try {
          copied = document.execCommand('copy');
        } finally {
          input.remove();
        }
        if (!copied) throw new Error('Clipboard copy was rejected.');
      }
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  }

  return (
    <div className={`pix-box ${compact ? 'compact-pix' : ''}`}>
      <div className={`pix-qr ${qrBase64 ? '' : 'pix-demo-qr'}`} aria-label={qrBase64 ? 'QR Code PIX real' : 'PIX de demonstração'}>
        {qrBase64
          ? <img src={`data:image/png;base64,${qrBase64}`} alt={`QR Code PIX no valor de ${currency.format(amount)}`} />
          : <span>DEMO</span>}
      </div>
      <div>
        <strong>{qrBase64 ? `PIX de ${currency.format(amount)}` : 'PIX demonstrativo'}</strong>
        {qrBase64 ? (
          <>
            <span>Escaneie pelo aplicativo do seu banco e confira o valor antes de confirmar.</span>
            {payment.pix_qr_payload && (
              <>
                <code aria-label="Código PIX copia e cola">{payment.pix_qr_payload}</code>
                <div className="pix-copy-row">
                  <button className="pix-copy-button" type="button" onClick={copyPixCode}>
                    {copyState === 'copied' ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                    {copyState === 'copied' ? 'Código copiado' : 'Copiar código PIX'}
                  </button>
                  <span className={`pix-copy-feedback ${copyState === 'error' ? 'error' : ''}`} role="status" aria-live="polite">
                    {copyState === 'error'
                      ? 'Não foi possível copiar. Selecione o código acima e copie manualmente.'
                      : copyState === 'copied'
                        ? 'Código pronto para colar no aplicativo do banco.'
                        : 'Também é possível copiar e colar no aplicativo do banco.'}
                  </span>
                </div>
                <small>Pagamento pendente até a confirmação pelo Mercado Pago.</small>
              </>
            )}
          </>
        ) : (
          <span>Este modo não gera cobrança real. Configure o Mercado Pago para emitir um QR Code PIX pagável.</span>
        )}
      </div>
    </div>
  );
}
