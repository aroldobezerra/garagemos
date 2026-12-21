import type { Metadata } from "next";
import { LegalPageLayout } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Política de privacidade e LGPD - GaragemOS",
  description: "Como o GaragemOS coleta, usa e protege dados pessoais, e como exercer seus direitos previstos na LGPD.",
};

const SUPPORT_EMAIL = "aroldo.brodrigues@gmail.com";

export default function PrivacidadePage() {
  return (
    <LegalPageLayout
      title="Política de privacidade e LGPD"
      description="Esta política explica quais dados o GaragemOS trata, para quais finalidades, como protegemos essas informações e como você pode exercer seus direitos."
      updatedAt="19/03/2026"
    >
      <section>
        <h2>1. Quem somos</h2>
        <p>
          O GaragemOS é uma plataforma de gestão para oficinas mecânicas. Para fins desta política, o
          controlador dos dados da conta (dados do titular/usuário da plataforma) é o responsável pelo
          GaragemOS, contatável pelo e-mail <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          Em relação aos dados de clientes finais cadastrados pela oficina dentro do sistema, a oficina é
          a controladora desses dados e o GaragemOS atua como operador, tratando-os conforme as instruções
          da oficina e para viabilizar o serviço.
        </p>
      </section>

      <section>
        <h2>2. Quais dados tratamos</h2>
        <ul>
          <li><strong>Dados de conta:</strong> nome, e-mail, telefone, senha (armazenada de forma protegida) e dados da oficina.</li>
          <li><strong>Dados operacionais inseridos pela oficina:</strong> clientes, veículos, ordens de serviço, orçamentos, produtos, pagamentos e registros relacionados.</li>
          <li><strong>Dados de uso e técnicos:</strong> informações de acesso, dispositivo/navegador, endereço IP e registros necessários à segurança e funcionamento.</li>
          <li><strong>Dados de cobrança:</strong> informações necessárias para processar assinaturas e pagamentos, tratadas por provedores de pagamento.</li>
        </ul>
      </section>

      <section>
        <h2>3. Para que usamos os dados</h2>
        <ul>
          <li>Criar e gerenciar sua conta e autenticar acessos.</li>
          <li>Fornecer as funcionalidades do sistema (OS, cadastros, agenda, financeiro etc.).</li>
          <li>Processar cobranças, trial e assinaturas.</li>
          <li>Enviar comunicações operacionais e de suporte.</li>
          <li>Prevenir fraudes, abusos e incidentes de segurança.</li>
          <li>Cumprir obrigações legais e regulatórias.</li>
        </ul>
      </section>

      <section>
        <h2>4. Bases legais (LGPD)</h2>
        <p>Tratamos dados pessoais com fundamento nas bases previstas na Lei Geral de Proteção de Dados (Lei nº 13.709/2018), principalmente:</p>
        <ul>
          <li><strong>Execução de contrato</strong> ou procedimentos preliminares (para fornecer o serviço).</li>
          <li><strong>Cumprimento de obrigação legal/regulatória</strong>.</li>
          <li><strong>Legítimo interesse</strong> (segurança, prevenção a fraudes, melhoria do produto), sempre com avaliação de impacto.</li>
          <li><strong>Consentimento</strong>, quando aplicável (por exemplo, comunicações opcionais).</li>
        </ul>
      </section>

      <section>
        <h2>5. Compartilhamento de dados</h2>
        <p>Podemos compartilhar dados apenas quando necessário, com:</p>
        <ul>
          <li><strong>Provedores de infraestrutura e hospedagem</strong> (para operar a plataforma).</li>
          <li><strong>Provedores de pagamento</strong> (para processar cobranças e assinaturas).</li>
          <li><strong>Ferramentas de comunicação/suporte</strong> (para atendimento).</li>
          <li><strong>Autoridades públicas</strong>, quando exigido por lei ou ordem válida.</li>
        </ul>
        <p>Não vendemos dados pessoais.</p>
      </section>

      <section>
        <h2>6. Armazenamento e segurança</h2>
        <p>
          Adotamos medidas técnicas e organizacionais razoáveis para proteger os dados contra acesso não
          autorizado, perda, alteração ou divulgação indevida (como controle de acesso, autenticação e
          criptografia em trânsito). Nenhum sistema é 100% seguro, mas trabalhamos continuamente para
          reduzir riscos.
        </p>
      </section>

      <section>
        <h2>7. Retenção e exclusão</h2>
        <p>
          Mantemos os dados pelo tempo necessário para fornecer o serviço, cumprir obrigações legais e
          resguardar direitos. Após o encerramento da conta, os dados podem ser excluídos ou anonimizados,
          respeitados prazos legais de guarda quando aplicáveis.
        </p>
      </section>

      <section id="lgpd">
        <h2>8. Seus direitos (LGPD)</h2>
        <p>Nos termos da LGPD, você pode solicitar:</p>
        <ul>
          <li>Confirmação do tratamento e acesso aos dados.</li>
          <li>Correção de dados incompletos, inexatos ou desatualizados.</li>
          <li>Anonimização, bloqueio ou eliminação de dados desnecessários/excessivos ou tratados em desconformidade.</li>
          <li>Portabilidade dos dados, quando aplicável.</li>
          <li>Eliminação de dados tratados com base no consentimento (quando cabível).</li>
          <li>Informação sobre compartilhamentos e sobre a possibilidade de não fornecer consentimento.</li>
          <li>Revogação do consentimento.</li>
          <li>Revisão de decisões tomadas unicamente com base em tratamento automatizado, quando aplicável.</li>
          <li>Petição à Autoridade Nacional de Proteção de Dados (ANPD).</li>
        </ul>
        <p>
          Para exercer seus direitos, envie um e-mail para <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> com o assunto
          “LGPD - solicitação do titular” e descreva seu pedido. Podemos solicitar informações para confirmar sua identidade.
        </p>
      </section>

      <section>
        <h2>9. Cookies</h2>
        <p>
          Usamos cookies e tecnologias semelhantes essenciais para funcionamento, autenticação e segurança da
          plataforma. Você pode gerenciar cookies no seu navegador, mas isso pode afetar o uso do sistema.
        </p>
      </section>

      <section>
        <h2>10. Atualizações desta política</h2>
        <p>
          Esta política pode ser atualizada. A versão vigente estará sempre nesta página com a data da
          última atualização.
        </p>
      </section>

      <section>
        <h2>11. Contato</h2>
        <p>
          Dúvidas sobre privacidade ou LGPD: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> · +55 (85) 92014-4923 · Caucaia, CE - Brasil.
        </p>
      </section>
    </LegalPageLayout>
  );
}
