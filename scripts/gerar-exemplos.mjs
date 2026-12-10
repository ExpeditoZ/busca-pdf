// Gera os PDFs de exemplo em public/exemplos/ (textos fictícios, escritos para o projeto).
// Uso: node scripts/gerar-exemplos.mjs
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { mkdir, writeFile } from "node:fs/promises";

const docs = {
  "regimento-escolar-exemplo.pdf": {
    title: "Regimento Escolar — Escola Exemplo (documento fictício)",
    sections: [
      ["1. Apresentação", "Este regimento reúne as regras de convivência, avaliação e funcionamento da Escola Exemplo. Ele vale para estudantes, famílias, professores e funcionários. Todo o conteúdo é fictício e foi criado apenas para demonstrar a busca em documentos."],
      ["2. Frequência", "A presença nas aulas é obrigatória. Para ser aprovado, o estudante precisa ter frequência mínima de 75% da carga horária de cada disciplina. Ausências justificadas por atestado médico devem ser entregues à secretaria em até cinco dias úteis. Quando o estudante ultrapassar o limite de ausências, a família será chamada para uma conversa com a coordenação pedagógica."],
      ["3. Avaliação e aprovação", "O ano letivo é dividido em quatro bimestres. Em cada bimestre o professor aplica pelo menos duas avaliações, que podem ser provas, trabalhos, seminários ou projetos. A média anual mínima para aprovação é 6,0 em cada disciplina. O desempenho é acompanhado pelo conselho de classe ao fim de cada bimestre."],
      ["4. Recuperação", "O estudante que terminar o bimestre com rendimento abaixo da média tem direito a estudos de recuperação paralela, com novas atividades e uma nova avaliação. Se, ao final do ano, a média continuar inferior a 6,0, ele fará a recuperação final em dezembro. Quem não alcançar a média mesmo depois da recuperação final poderá ficar retido na série, após análise do conselho de classe."],
      ["5. Horários", "As aulas do turno da manhã começam às 7h e terminam às 11h40. O turno da tarde funciona das 13h às 17h40. O portão fecha 15 minutos após o início das aulas. Atrasos frequentes são comunicados à família."],
      ["6. Biblioteca", "A biblioteca funciona de segunda a sexta, das 8h às 21h. Cada estudante pode pegar até três livros emprestados por vez, pelo prazo de 14 dias, com uma renovação. Livros danificados ou perdidos devem ser repostos."],
      ["7. Uso de celular", "O uso de celulares e fones de ouvido durante as aulas só é permitido quando o professor autorizar para uma atividade pedagógica. Nos intervalos o uso é livre. Aparelhos usados sem autorização podem ser recolhidos e devolvidos ao responsável."],
      ["8. Uniforme", "O uso do uniforme é obrigatório em todas as atividades escolares, incluindo passeios. A escola oferece kits gratuitos para estudantes em situação de vulnerabilidade, mediante cadastro na secretaria."],
      ["9. Direitos dos estudantes", "São direitos do estudante: receber ensino de qualidade, conhecer os critérios de avaliação com antecedência, pedir revisão do resultado de uma avaliação em até três dias após a divulgação, participar do grêmio estudantil e ser tratado com respeito por todos."],
      ["10. Deveres dos estudantes", "São deveres do estudante: frequentar as aulas com pontualidade, cuidar do patrimônio da escola, respeitar colegas, professores e funcionários e cumprir as atividades propostas. Atos de violência, discriminação ou intimidação, inclusive pela internet, são considerados infrações graves."],
      ["11. Medidas disciplinares", "Conforme a gravidade, as medidas são: advertência oral, advertência escrita com ciência da família, suspensão de atividades por até três dias e, em último caso, transferência por decisão do conselho escolar. Toda medida garante ao estudante o direito de defesa."],
      ["12. Transferência e documentos", "A declaração de transferência é emitida em até dois dias úteis após o pedido. O histórico escolar completo fica pronto em até 30 dias. Pedidos devem ser feitos pelo responsável legal na secretaria, com documento de identidade."],
      ["13. Alimentação", "A merenda escolar é gratuita e servida no intervalo de cada turno. Estudantes com alergias ou restrições alimentares devem apresentar laudo para receber cardápio adaptado."],
    ],
  },
  "guia-seguranca-digital.pdf": {
    title: "Guia Prático de Segurança Digital (documento fictício)",
    sections: [
      ["Introdução", "Este guia reúne cuidados simples para proteger contas, dinheiro e dados pessoais no dia a dia. Ele foi escrito para pessoas sem conhecimento técnico e serve como exemplo para a busca em documentos."],
      ["Senhas", "Use uma senha diferente para cada serviço. Prefira frases longas, com quatro ou mais palavras aleatórias, como 'janela-cacto-violão-farol'. Elas são mais fáceis de lembrar e mais difíceis de adivinhar do que combinações curtas com símbolos. Nunca use datas de aniversário, nomes de familiares ou sequências como 123456."],
      ["Gerenciador de senhas", "Um gerenciador de senhas guarda todas as suas senhas em um cofre protegido por uma senha mestra. Ele também cria senhas aleatórias e preenche os formulários automaticamente. Existem opções gratuitas e de código aberto."],
      ["Verificação em duas etapas", "Ative a verificação em duas etapas em e-mail, redes sociais, banco e WhatsApp. Com ela, além da senha, é preciso um código temporário gerado no celular. Mesmo que alguém descubra sua senha, não conseguirá entrar sem esse segundo fator. Prefira aplicativos autenticadores em vez de códigos por SMS."],
      ["Golpe do código do WhatsApp", "Nenhuma empresa, loja ou pessoa conhecida precisa do código de seis dígitos que o WhatsApp envia por SMS. Se alguém pedir esse código, mesmo dizendo que é para confirmar um cadastro, uma promoção ou uma entrega, é golpe: com ele o criminoso assume sua conta e pede dinheiro aos seus contatos. Ative o PIN de confirmação em duas etapas nas configurações do aplicativo."],
      ["Golpe do falso parente", "Desconfie de mensagens de números desconhecidos dizendo 'troquei de número' e pedindo transferências urgentes. Antes de enviar qualquer valor, ligue para o número antigo da pessoa ou faça uma pergunta que só ela saberia responder."],
      ["Pix com segurança", "Confira o nome do recebedor antes de confirmar qualquer Pix. Configure no aplicativo do banco um limite menor para transferências noturnas. Em caso de golpe, avise o banco imediatamente e registre um boletim de ocorrência: o Mecanismo Especial de Devolução pode ajudar a recuperar o valor."],
      ["Links e e-mails falsos (phishing)", "Mensagens que criam urgência, como 'sua conta será bloqueada hoje', costumam ser falsas. Não clique em links recebidos por SMS ou e-mail; abra o aplicativo ou digite o endereço do site oficial. Observe erros de português e endereços parecidos com os originais."],
      ["Wi-Fi público", "Evite acessar banco ou fazer compras em redes Wi-Fi abertas de shoppings, aeroportos e cafés. Se precisar, use os dados móveis do celular. Desative a conexão automática a redes desconhecidas."],
      ["Atualizações", "Mantenha sistema operacional, navegador e aplicativos sempre atualizados. As atualizações corrigem falhas que criminosos usam para invadir aparelhos. Ative a atualização automática sempre que possível."],
      ["Cópias de segurança", "Faça backup regular de fotos e documentos importantes em um serviço de nuvem e em um HD externo. Assim, se o aparelho for roubado, quebrar ou for atacado por um vírus de sequestro de dados, você não perde seus arquivos."],
      ["Celular roubado", "Se o celular for roubado, bloqueie a linha com a operadora, peça ao banco o bloqueio dos aplicativos, troque as senhas do e-mail e use o recurso de localizar e apagar o aparelho remotamente. Anote antes o número IMEI, que aparece ao discar *#06#."],
    ],
  },
};

const A4 = [595.28, 841.89];
const M = 60;

function wrap(text, font, size, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? line + " " + word : word;
    if (font.widthOfTextAtSize(test, size) > width && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

await mkdir("public/exemplos", { recursive: true });
for (const [file, { title, sections }] of Object.entries(docs)) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setAuthor("Busca Inteligente em PDFs — exemplo");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage(A4);
  let y = A4[1] - M;
  const width = A4[0] - 2 * M;
  const ensure = (h) => {
    if (y - h < M) {
      page = pdf.addPage(A4);
      y = A4[1] - M;
    }
  };
  for (const l of wrap(title, bold, 18, width)) {
    page.drawText(l, { x: M, y, size: 18, font: bold, color: rgb(0.15, 0.17, 0.35) });
    y -= 26;
  }
  y -= 10;
  sections.forEach(([heading, body], i) => {
    // Um bloco novo a cada poucas seções, para o documento ter várias páginas.
    if (i > 0 && i % 3 === 0) y = M - 1;
    ensure(60);
    page.drawText(heading, { x: M, y, size: 13, font: bold, color: rgb(0.31, 0.27, 0.9) });
    y -= 22;
    for (const l of wrap(body, regular, 11, width)) {
      ensure(16);
      page.drawText(l, { x: M, y, size: 11, font: regular, color: rgb(0.1, 0.1, 0.15) });
      y -= 16;
    }
    y -= 14;
  });
  pdf.getPages().forEach((p, i, all) =>
    p.drawText(`Página ${i + 1} de ${all.length}`, { x: A4[0] - M - 70, y: 30, size: 9, font: regular, color: rgb(0.5, 0.5, 0.55) }),
  );
  await writeFile(`public/exemplos/${file}`, await pdf.save());
  console.log(file, pdf.getPageCount(), "páginas");
}
