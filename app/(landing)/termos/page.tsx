import type { Metadata } from "next";
import { LegalPageLayout } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Termos de uso - GaragemOS",
  description: "Termos de uso do GaragemOS: condições para uso da plataforma de gestão de ordens de serviço para oficinas mecânicas.",
};

const SUPPORT_EMAIL = "aroldo.brodrigues@gmail.com";

export default function TermosPage() {
  return (
    <LegalPageLayout
      title="Termos de uso"
      description="Estes termos definem as regras para uso do GaragemOS. Ao criar uma conta ou utilizar a plataforma, você concorda com as condições abaixo."
      updatedAt="19/03/2026"
    >
      <section>
        <h2>1. Sobre o GaragemOS</h2>
        <p>
          O GaragemOS é uma plataforma online de gestão para oficinas mecânicas, destinada a organizar
          ordens de serviço, cadastros, orçamentos, agenda, estoque, financeiro e comunicações relacionadas
          à operação da oficina.
        </p>
      </section>

      <section>
        <h2>2. Conta e acesso</h2>
        <ul>
          <li>Você deve fornecer informações verdadeiras e manter seus dados de acesso atualizados.</li>
          <li>O acesso à conta é pessoal e deve ser protegido por senha segura.</li>
          <li>Você é responsável pelas atividades realizadas com seu usuário dentro da plataforma.</li>
          <li>Avise o suporte se identificar uso não autorizado da sua conta.</li>
        </ul>
      </section>

      <section>
        <h2>3. Uso permitido</h2>
        <p>Ao usar o GaragemOS, você concorda em:</p>
        <ul>
          <li>Utilizar a plataforma apenas para fins lícitos e relacionados à gestão da sua oficina.</li>
          <li>Não tentar invadir, interromper, copiar indevidamente ou comprometer a segurança do sistema.</li>
          <li>Não inserir conteúdo ilegal, fraudulento ou que viole direitos de terceiros.</li>
          <li>Respeitar os limites e recursos do plano contratado.</li>
        </ul>
      </section>

      <section>
        <h2>4. Planos, trial e pagamentos</h2>
        <ul>
          <li>O GaragemOS pode oferecer período de teste (trial) conforme divulgado na página de preços.</li>
          <li>Valores, recursos e limites de cada plano estão descritos na página de preços vigente.</li>
          <li>Pagamentos e renovações são processados conforme o meio de pagamento contratado.</li>
          <li>O não pagamento pode resultar em suspensão ou limitação do acesso até a regularização.</li>
          <li>Cancelamentos seguem as condições apresentadas no momento da contratação.</li>
        </ul>
      </section>

      <section>
        <h2>5. Dados inseridos na plataforma</h2>
        <p>
          Os dados cadastrados por você (clientes, veículos, ordens de serviço, produtos, valores e demais
          registros) permanecem sob sua responsabilidade. Você declara que possui base legal para cadastrar
          dados de terceiros na plataforma, especialmente dados de clientes da sua oficina.
        </p>
      </section>

      <section>
        <h2>6. Disponibilidade e suporte</h2>
        <p>
          Trabalhamos para manter o serviço disponível e seguro, mas podem ocorrer indisponibilidades por
          manutenção, atualizações, falhas de terceiros ou fatores fora do nosso controle. O suporte pode
          ser contatado pelo e-mail <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </section>

      <section>
        <h2>7. Propriedade intelectual</h2>
        <p>
          A marca GaragemOS, o software, o layout e os materiais da plataforma pertencem aos seus respectivos
          titulares. É proibido copiar, modificar, distribuir ou explorar comercialmente qualquer parte sem
          autorização prévia.
        </p>
      </section>

      <section>
        <h2>8. Suspensão e encerramento</h2>
        <p>
          Podemos suspender ou encerrar o acesso em caso de violação destes termos, uso ilegal, fraude,
          risco à segurança ou inadimplência. Você pode solicitar o encerramento da sua conta pelo suporte.
        </p>
      </section>

      <section>
        <h2>9. Limitação de responsabilidade</h2>
        <p>
          O GaragemOS é uma ferramenta de apoio à gestão. As decisões operacionais, comerciais, fiscais e
          legais tomadas com base nas informações registradas são de responsabilidade da oficina usuária.
        </p>
      </section>

      <section>
        <h2>10. Alterações destes termos</h2>
        <p>
          Estes termos podem ser atualizados para refletir melhorias no serviço ou exigências legais. A
          versão vigente será sempre publicada nesta página, com a data de atualização.
        </p>
      </section>

      <section>
        <h2>11. Contato</h2>
        <p>
          Dúvidas sobre estes termos: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> ou telefone/WhatsApp +55 (85) 92014-4923.
        </p>
      </section>
    </LegalPageLayout>
  );
}
