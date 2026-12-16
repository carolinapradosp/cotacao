# Prado Seguros | Cotações de proteção veicular

Aplicação para comparar planos, emitir propostas e acompanhar negociações de proteção veicular. O vendedor consulta a FIPE, ajusta os adicionais e compartilha a proposta com o cliente. O administrador também acompanha a equipe e gerencia o catálogo comercial.

**Tecnologias** · Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Zod, Supabase Auth, PostgreSQL, Vitest e PGlite.

## Acesso rápido

[Abrir a aplicação](https://prado-seguros.vercel.app/) · [Consultar o manual ilustrado de cotação (PDF)](docs/Manual-Prado-Seguros.pdf)

O ambiente publicado já tem o catálogo carregado. Para avaliar o sistema pelo navegador, use os acessos de teste fornecidos no formulário de entrega. A configuração do Supabase é necessária apenas para montar um ambiente próprio.

## Como avaliar a aplicação

Use dados fictícios. Para reproduzir o caso P01, escolha a base **Ligados Internos**, a data **14/12/2026** e a UF **SP**. Informe **Hyundai**, modelo **Creta Attitude 1.6 16V Flex Aut.**, ano **2018** e valor FIPE de **R$ 77.829,00**. Sem adicionais ou cupom, o plano Principal custa **R$ 329,05 por mês**, com adesão de **R$ 249,99** e participação de **R$ 5.448,03**.

1. Entre como **vendedor** e abra **Nova negociação**.
2. Preencha os dados do cliente e do veículo. Use **Consultar FIPE** ou informe os dados manualmente.
3. Em **Revisão**, confira a base, a UF de circulação e a data da cotação. Clique em **Comparar planos**.
4. Selecione um plano, ajuste os adicionais e confira a mensalidade, a adesão e a participação. Clique em **Gerar proposta**.
5. Use **Copiar link** e abra a proposta em uma janela anônima. O cliente consegue consultá-la sem uma conta. Para enviar pelo WhatsApp, confirme o envio no próprio aplicativo.
6. Volte ao **Histórico** para conferir o número e os valores. No **Funil**, altere a etapa da negociação e confira os indicadores em **Início**.
7. Entre como **administrador** e localize a negociação do vendedor no funil da equipe. Abra **Configurações** para consultar as tabelas de preço.

Se o veículo estiver fora da tabela, use **Registrar fora da tabela**. O sistema guarda o motivo sem gerar planos ou um link de proposta.

| Recurso | Vendedor | Administrador |
| --- | --- | --- |
| Simular e emitir cotações | Sim | Sim |
| Histórico | Próprias emissões | Próprias emissões |
| Funil e indicadores | Próprias negociações | Toda a equipe |
| Editar o catálogo | Não | Sim |

## Como rodar localmente

Use Node.js 24, npm e um projeto Supabase. Para criar um banco do zero, tenha em mãos o arquivo original `dados.json` fornecido com o desafio. O catálogo comercial fica fora do repositório público.

### 1. Instalar as dependências

Na raiz do repositório clonado, execute os comandos abaixo.

```bash
npm ci
mkdir -p data
```

Coloque o arquivo original em `data/dados.json`. Ele é necessário para a importação inicial e para a suíte completa de testes. Depois da importação, a aplicação consulta o catálogo no Supabase.

### 2. Configurar o ambiente

Crie o arquivo `.env.local` na raiz do projeto e preencha os dois valores com os dados do mesmo projeto Supabase.

```dotenv
SUPABASE_URL=https://SEU_PROJETO.supabase.co
SUPABASE_SECRET_KEY=SUA_CHAVE_SECRETA_DO_SERVIDOR
```

A chave secreta é usada apenas no servidor e no script de importação. Mantenha as duas variáveis sem o prefixo `NEXT_PUBLIC_`. Não inclua credenciais, arquivos de ambiente ou o catálogo original em commits.

### 3. Preparar o banco e os acessos

Em um projeto Supabase novo, execute cada script no **SQL Editor** na ordem abaixo. Entre o primeiro e o segundo script, crie as contas no painel de autenticação.

1. Execute [01-prado.sql](supabase/01-prado.sql) para criar as tabelas, restrições e gatilhos.
2. Em **Authentication → Users**, crie duas contas com e-mail e senha, uma para cada perfil. Confirme os e-mails para permitir o login.
3. Cole [02-perfis.sql](supabase/02-perfis.sql) no editor. Substitua os e-mails de exemplo pelos das contas criadas, ajuste os nomes e informe o WhatsApp com código do país e DDD, apenas com dígitos. Execute o script e confira se o resultado contém um perfil `admin` e um `vendedor`. O nome e o WhatsApp do emissor aparecem na proposta pública.
4. Execute [03-funil.sql](supabase/03-funil.sql) para habilitar o acompanhamento das negociações.
5. Execute [04-configuracoes.sql](supabase/04-configuracoes.sql) para habilitar a edição do catálogo com controle de revisão.

> **“Perfil comercial não configurado”** indica que vale conferir o vínculo entre a conta e a tabela `prado_perfis`. Verifique os e-mails e execute o segundo script no SQL Editor. Editar o arquivo localmente não altera o banco.

### 4. Importar o catálogo e iniciar a aplicação

```bash
node --env-file=.env.local scripts/importar-prado.mjs
npm run dev
```

Acesse [localhost:3000](http://localhost:3000) com uma das contas criadas. A primeira importação carrega 298 faixas de preço e exclui os casos de conferência do catálogo operacional. Uma nova execução preserva o catálogo existente, inclusive as alterações feitas no painel.

## Testes e verificação

Para executar **72 testes sem o catálogo da empresa e sem conexão com o Supabase**, instale as dependências e rode o comando abaixo.

```bash
npm test -- lib/cotacoes/regras.test.ts lib/cotacoes/emissao.integration.test.ts lib/dashboard.test.ts
```

Com o arquivo original em `data/dados.json`, execute a suíte completa e as verificações de qualidade.

```bash
npm test -- --reporter=verbose
npm run lint
npx tsc --noEmit
npm run build
```

| Suíte | Testes | O que verifica |
| --- | ---: | --- |
| [Motor](lib/cotacoes/motor.test.ts) | 22 | Casos oficiais P01 a P10 e cenários complementares de cálculo |
| [Regras R1 a R25](lib/cotacoes/regras.test.ts) | 55 | Limites, vigências, elegibilidade, composição e descontos com catálogo fictício |
| [Emissão R26](lib/cotacoes/emissao.integration.test.ts) | 12 | Persistência, integridade do registro e prevenção de duplicidade |
| [Configurações](lib/servidor/editar.test.ts) | 6 | Validação de alterações no catálogo |
| [Dashboard](lib/dashboard.test.ts) | 5 | Indicadores, ordenação e virada do dia em São Paulo |
| **Total** | **100** | |

Os testes de emissão exercitam a rota de gravação e executam o SQL em uma instância PostgreSQL em memória com PGlite. A sessão, o catálogo e a comunicação com o Supabase são simulados. O roteiro de avaliação no início deste documento complementa a suíte com a verificação do login real, da visibilidade por perfil e da proposta pública.

## Decisões de implementação

- **Simulação e emissão separadas.** O [motor de cotação](lib/cotacoes/motor.ts) recebe os dados do veículo e o catálogo. Antes de gravar, a [rota de emissão](app/api/emitir/route.ts) recalcula os valores no servidor. Se o resultado divergir da prévia, o vendedor precisa comparar os planos novamente.
- **Histórico preservado.** Cada emissão guarda o resultado daquele momento, incluindo os preços, os serviços e o plano escolhido. Alterar a tabela não modifica propostas anteriores. Repetir a mesma solicitação de emissão retorna o registro já criado.
- **Acesso por perfil.** O [servidor](lib/servidor/banco.ts) valida a sessão e consulta o perfil comercial. As rotas aplicam as permissões antes de acessar os dados. A proposta pública usa um token individual. Qualquer pessoa com o link pode visualizá-la, por isso compartilhe-o apenas com o destinatário.
- **Limites do fluxo.** Os rascunhos ficam em memória e se perdem ao recarregar a página. A negociação entra no funil ao registrar a cotação. O indicador diário conta propostas geradas e não confirma o envio pelo WhatsApp.

## Publicação

Configure `SUPABASE_URL` e `SUPABASE_SECRET_KEY` no ambiente de produção do serviço de hospedagem. Use um projeto Supabase com os scripts aplicados, os perfis configurados e o catálogo importado. Para testar a versão de produção localmente, execute `npm run build` e depois `npm start`.

Depois da publicação, gere uma nova proposta pelo endereço publicado. O link usa o domínio em que a proposta foi gerada. Abra-o no celular, sem sessão ativa, e confira os valores com o histórico do emissor.
