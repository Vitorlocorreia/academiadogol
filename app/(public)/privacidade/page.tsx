import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Política de Privacidade | Academia do Gol',
  description: 'Política de Privacidade e Proteção de Dados (LGPD) do site e aplicativo Academia do Gol.',
}

export default function PrivacidadePage() {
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
            Política de Privacidade
          </h1>
          <p className="text-xs mt-2 font-medium" style={{ color: 'var(--text-secondary)' }}>
            Última atualização: Dezembro de 2026 • Academia do Gol — Futebol Society
          </p>
        </div>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            1. Dados Coletados
          </h2>
          <p>
            Coletamos apenas os dados estritamente necessários para realizar e gerenciar suas reservas de campos e contratos de mensalistas na Academia do Gol: nome completo, número de WhatsApp/telefone, CPF (exigido pelo gateway bancário Asaas para emissão de cobranças PIX) e, opcionalmente, e-mail.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            2. Finalidade do Uso
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Confirmar reservas avulsas, pacotes de festa e horários fixos de mensalistas;</li>
            <li>Emitir cobranças PIX e processar estornos automáticos em caso de cancelamento elegível;</li>
            <li>Enviar notificações sobre confirmação de pagamento, lembretes de jogos e vencimento de mensalidades;</li>
            <li>Permitir a consulta de histórico de reservas e contratos pelo número de telefone.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            3. Compartilhamento e Segurança
          </h2>
          <p>
            Não vendemos ou compartilhamos seus dados pessoais com terceiros para fins comerciais. Os dados trafegam sob criptografia HTTPS e são processados apenas por provedores essenciais de infraestrutura (Supabase) e pagamentos (Asaas).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <h2 className="text-base font-bold uppercase" style={{ color: 'var(--text-primary)' }}>
            4. Exclusão de Conta e Direitos do Titular (LGPD)
          </h2>
          <p>
            Você pode solicitar a visualização, correção ou exclusão/anonimização definitiva dos seus dados pessoais diretamente pelo botão <strong>&ldquo;Excluir minha conta&rdquo;</strong> dentro da aba <em>Perfil</em> do aplicativo Academia do Gol ou entrando em contato pelo WhatsApp oficial <strong>(81) 99909-6142</strong>.
          </p>
        </section>
      </div>
    </div>
  )
}
