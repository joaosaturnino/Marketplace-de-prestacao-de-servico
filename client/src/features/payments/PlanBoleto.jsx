import { CheckCircle2, Copy, Printer, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import montserratBold from '@fontsource/montserrat/files/montserrat-latin-700-normal.woff2';
import montserratRegular from '@fontsource/montserrat/files/montserrat-latin-400-normal.woff2';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatDateOnly(value) {
  if (!value) return 'Não agendada';
  return new Date(value).toLocaleDateString('pt-BR');
}

function formatBoletoLine(value) {
  return value ? String(value).replace(/\s+/g, ' ').trim() : '';
}

function calculateLateFee(amount, rate) {
  const normalizedAmount = Number(amount || 0);
  const normalizedRate = Number(rate || 0);
  if (!Number.isFinite(normalizedAmount) || !Number.isFinite(normalizedRate)) return 0;
  return Number(((normalizedAmount * normalizedRate) / 100).toFixed(2));
}

export function PlanBoleto({ payment, title = 'Boleto da assinatura', description = 'Use a linha digitável abaixo para pagar o plano selecionado.', compact = false }) {
  const [copied, setCopied] = useState(false);
  const digitableLine = payment.digitable_line || payment.boleto_digitable_line;
  const boletoCode = payment.boleto_code;
  const dueDate = payment.due_date || payment.boleto_due_date;
  const lateFeeRate = Number(payment.late_fee_rate || 0);
  const lateFeeAmount = calculateLateFee(payment.amount || payment.total_amount || 0, lateFeeRate);
  const totalWithLateFee = Number(payment.amount || payment.total_amount || 0) + lateFeeAmount;
  const printId = `boleto-${payment.boletoType || payment.method || 'item'}-${payment.id || boletoCode || 'recente'}`;
  const isPaid = (payment.status || payment.payment_status) === 'PAGO';
  const isOverdue = dueDate && !isPaid && new Date(`${dueDate}T23:59:59`).getTime() < Date.now();

  async function copyValue(value) {
    if (!value) return;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(value);
      } else {
        const input = document.createElement('textarea');
        input.value = value;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function printBoleto() {
    const boleto = document.getElementById(printId);
    if (!boleto) return;
    const printWindow = window.open('', '_blank', 'width=760,height=860');
    if (!printWindow) return;
    printWindow.document.write(`<!doctype html><html><head><title>${title}</title><style>@font-face{font-family:Montserrat;src:url('${montserratRegular}') format('woff2');font-weight:400}@font-face{font-family:Montserrat;src:url('${montserratBold}') format('woff2');font-weight:700}body{margin:0;padding:32px;font-family:Montserrat,Arial,sans-serif;color:#18212f}.print-boleto{max-width:680px;margin:auto;border:1px solid #c5d0da;border-top:5px solid #f8a900;border-radius:10px;padding:24px}h2{margin:10px 0 8px}p{color:#667587;line-height:1.5}.summary{display:flex;gap:12px;margin:24px 0}.summary div{flex:1;padding:14px;border:1px solid #d9e1e8;border-radius:8px;background:#f3f6f8}.label{display:block;color:#667587;font-size:12px;text-transform:uppercase;font-weight:bold;margin-bottom:6px}.line{padding:16px;border:1px dashed #9aa8b6;border-radius:8px;background:#f3f6f8;font:16px monospace;overflow-wrap:anywhere}.code{margin-top:18px;color:#667587;font-size:12px}</style></head><body><div class="print-boleto">${boleto.querySelector('.boleto-head')?.outerHTML || ''}${boleto.querySelector('.boleto-summary')?.outerHTML || ''}${boleto.querySelector('.boleto-line-label')?.outerHTML || ''}${boleto.querySelector('.boleto-line')?.outerHTML || ''}${boleto.querySelector('.boleto-footer')?.outerHTML || ''}</div></body></html>`);
    printWindow.document.close();
    printWindow.document.fonts.ready.then(() => {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    });
  }

  return (
    <section className={`boleto-box ${compact ? 'compact-boleto' : ''}`} id={printId}>
      <div className="boleto-head">
        <div>
          <span className="eyebrow"><ReceiptText size={16} /> {title}</span>
          <h3>{payment.plan_name || payment.service_title || 'Cobrança da plataforma'}</h3>
          <p>{description}</p>
        </div>
        <div className="boleto-status-stack">
          <StatusBadge value={payment.status || payment.payment_status || 'PENDENTE'} />
          {isOverdue && <span className="boleto-overdue">Vencido</span>}
        </div>
      </div>
      <div className="boleto-summary">
        <div><span>Valor do boleto</span><strong>{currency.format(payment.amount || payment.total_amount || 0)}</strong></div>
        <div><span>Vencimento</span><strong className={isOverdue ? 'boleto-date-overdue' : ''}>{formatDateOnly(dueDate)}</strong></div>
        <div><span>Multa vencimento</span><strong>{lateFeeRate.toFixed(2)}%</strong></div>
        <div><span>Total se vencido</span><strong>{currency.format(totalWithLateFee)}</strong></div>
      </div>
      <div className="boleto-line-label"><span>Linha digitável</span><small>Copie e cole no aplicativo do seu banco</small></div>
      <div className="boleto-line">
        <strong>{formatBoletoLine(digitableLine) || 'Linha digitável indisponível'}</strong>
        <button type="button" className="icon-button" onClick={() => copyValue(digitableLine)} disabled={!digitableLine} title="Copiar linha digitável" aria-label="Copiar linha digitável">
          {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <div className="boleto-footer">
        <small>Código de barras: {boletoCode || '-'}</small>
        <div className="boleto-actions">
          <button type="button" onClick={() => copyValue(boletoCode)} disabled={!boletoCode} title="Copiar código de barras"><Copy size={16} /> Copiar código</button>
          <button type="button" onClick={printBoleto} title="Imprimir boleto"><Printer size={16} /> Imprimir</button>
        </div>
      </div>
    </section>
  );
}
