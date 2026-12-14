import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Termos de Uso | Academia do Gol',
  description: 'Termos de Uso, Regras de Reserva e Política de Cancelamento da Academia do Gol.',
}

export default function TermosPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12">
      <div
        className="p-6 sm:p-10 space-y-6"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '4px',
        }}
      >
        <div className="pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <h1
            className="uppercase leading-none"
            style={{
              fontFamily: "'Bebas Neue', 'Arial Black', sans-serif",
              fontSize: '2.4rem',
              color: 'var(--text-primary)',
            }}
          >
            Termos de Uso e Cancelamento
          </h1>
          <p className="text-xs mt-2 font-medium" style={{ color: 'var(--text-secondary)' }}>
            Última atualização: Dezembro de 2026 • Academia do Gol — Futebol Society
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            1. Reservas Avulsas e Sinal PIX
          </h2>
          <p>
            A reserva de horário avulso ou pacote de festa é confirmada imediatamente após o pagamento do sinal via PIX (valor padrão de R$ 150,00 ou conforme pacote selecionado). O saldo restante deve ser quitado na recepção da unidade no dia do evento.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            2. Política de Cancelamento e Estorno (48 Horas)
          </h2>
          <p>
            Cancelamentos solicitados com mais de <strong>48 horas de antecedência</strong> do horário reservado têm direito ao estorno automático do sinal pago via PIX. Cancelamentos efetuados com menos de 48 horas de antecedência resultam na retenção do sinal conforme política operacional da arena.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            3. Contratos Fixos (Mensalistas)
          </h2>
          <p>
            Os horários de contratos fixos ficam reservados exclusivamente para a turma cadastrada durante a vigência ativa. As mensalidades podem ser quitadas via PIX diretamente pelo aplicativo, pelo site ou presencialmente na recepção.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            4. Contato e Suporte
          </h2>
          <p>
            Em caso de dúvidas sobre horários, chuvas, reagendamentos ou contratos, fale com nossa equipe pelo WhatsApp oficial: <strong>(81) 99909-6142</strong>.
          </p>
        </section>
      </div>
    </div>
  )
}
