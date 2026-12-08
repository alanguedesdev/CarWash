// Cadastro de clientes do CarWash. Para adicionar um cliente, inclua um SVG em public/characters/ e um objeto neste catálogo.
export const CUSTOMERS = [
  {
    "id": "rafael",
    "gender": "male",
    "name": "Rafael Martins",
    "age": 28,
    "occupation": "Analista de sistemas",
    "personality": "Prático e simpático",
    "request": "Quero uma lavagem completa. Voltei de uma viagem e a lataria está coberta de poeira e insetos.",
    "service": "Lavagem completa + remoção de insetos",
    "lines": [
      "Oi! Sou Rafael Martins, tenho 28 anos e trabalho com tecnologia.",
      "Acabei de voltar de uma viagem longa. A frente do carro está cheia de insetos e a lataria pegou muita poeira.",
      "Quero uma lavagem completa, com atenção especial à dianteira. Consegue deixar brilhando?"
    ]
  },
  {
    "id": "camila",
    "gender": "female",
    "name": "Camila Souza",
    "age": 26,
    "occupation": "Arquiteta",
    "personality": "Detalhista e exigente",
    "request": "Preciso de uma lavagem cuidadosa e de cera para realçar o brilho da pintura.",
    "service": "Lavagem detalhada + enceramento",
    "lines": [
      "Olá! Sou Camila, tenho 26 anos e sou arquiteta.",
      "Sou bem cuidadosa com meu carro e gosto de ver a pintura com aquele brilho bonito.",
      "Quero uma lavagem detalhada e uma boa camada de cera. Pode caprichar no acabamento?"
    ]
  },
  {
    "id": "bruno",
    "gender": "male",
    "name": "Bruno Almeida",
    "age": 34,
    "occupation": "Representante comercial",
    "personality": "Comunicativo e tranquilo",
    "request": "O carro voltou de uma estrada de terra. Preciso tirar barro das laterais e das rodas.",
    "service": "Lavagem externa pesada",
    "lines": [
      "Bom dia! Meu nome é Bruno, tenho 34 anos e trabalho viajando pela região.",
      "Peguei uma estrada de terra ontem e o barro tomou conta das laterais e das rodas.",
      "Preciso de uma limpeza externa pesada, principalmente nas caixas de roda. Vamos nessa?"
    ]
  },
  {
    "id": "fernanda",
    "gender": "female",
    "name": "Fernanda Costa",
    "age": 31,
    "occupation": "Médica veterinária",
    "personality": "Alegre e cuidadosa",
    "request": "Quero remover pelos de animais e odores do interior, além de limpar a parte externa.",
    "service": "Higienização interna + lavagem externa",
    "lines": [
      "Oi! Eu sou a Fernanda, tenho 31 anos e sou veterinária.",
      "Sempre levo alguns materiais e às vezes meus pacientes peludos acabam deixando pelos no carro.",
      "Queria uma higienização interna caprichada para tirar pelos e odores, junto com uma lavagem por fora."
    ]
  },
  {
    "id": "lucas",
    "gender": "male",
    "name": "Lucas Ferreira",
    "age": 19,
    "occupation": "Estudante",
    "personality": "Descontraído e econômico",
    "request": "Uma lavagem rápida, com limpeza dos vidros e remoção das marcas de chuva.",
    "service": "Lavagem rápida + vidros",
    "lines": [
      "E aí! Sou Lucas, tenho 19 anos e estou na faculdade.",
      "Estou com o orçamento apertado, mas queria dar uma renovada no visual do carro.",
      "Pode fazer uma lavagem rápida e deixar os vidros sem aquelas marcas de chuva?"
    ]
  },
  {
    "id": "mariana",
    "gender": "female",
    "name": "Mariana Oliveira",
    "age": 29,
    "occupation": "Fotógrafa",
    "personality": "Criativa e observadora",
    "request": "Preciso remover areia e marcas de maresia depois de um fim de semana na praia.",
    "service": "Lavagem pós-praia + descontaminação leve",
    "lines": [
      "Oi, tudo bem? Sou Mariana, tenho 29 anos e trabalho como fotógrafa.",
      "Passei o fim de semana fotografando na praia e trouxe areia e maresia junto com o carro.",
      "Quero remover toda a areia e cuidar da pintura para tirar as marcas da maresia."
    ]
  },
  {
    "id": "eduardo",
    "gender": "male",
    "name": "Eduardo Lima",
    "age": 46,
    "occupation": "Professor",
    "personality": "Paciente e cordial",
    "request": "Quero uma lavagem tradicional, com atenção aos vidros e aos detalhes externos.",
    "service": "Lavagem tradicional caprichada",
    "lines": [
      "Bom dia! Sou Eduardo Lima, tenho 46 anos e sou professor.",
      "Gosto de manter meu carro sempre limpo, sem exageros e sem pressa.",
      "Quero uma lavagem tradicional bem feita, com vidros limpos e atenção aos detalhes."
    ]
  },
  {
    "id": "patricia",
    "gender": "female",
    "name": "Patrícia Mendes",
    "age": 38,
    "occupation": "Contadora",
    "personality": "Organizada e objetiva",
    "request": "Preciso de limpeza cuidadosa do painel, dos plásticos internos e da lataria.",
    "service": "Limpeza interna + lavagem externa",
    "lines": [
      "Olá! Meu nome é Patrícia, tenho 38 anos e sou contadora.",
      "Uso o carro todos os dias e o painel e os plásticos internos estão precisando de cuidado.",
      "Quero uma limpeza interna cuidadosa e uma lavagem externa. Só peço atenção aos acabamentos."
    ]
  },
  {
    "id": "thiago",
    "gender": "male",
    "name": "Thiago Santos",
    "age": 27,
    "occupation": "Personal trainer",
    "personality": "Enérgico e bem-humorado",
    "request": "Quero lavar a carroceria e dar atenção especial às rodas, que estão bem encardidas.",
    "service": "Lavagem externa + limpeza de rodas",
    "lines": [
      "Fala! Sou Thiago, tenho 27 anos e trabalho como personal trainer.",
      "Minha rotina é corrida e acabei deixando a sujeira acumular, principalmente nas rodas.",
      "Quero uma lavagem por fora e uma limpeza reforçada nas rodas. Bora deixar esse carro novo!"
    ]
  },
  {
    "id": "juliana",
    "gender": "female",
    "name": "Juliana Rocha",
    "age": 24,
    "occupation": "Designer",
    "personality": "Criativa e perfeccionista",
    "request": "Quero uma lavagem delicada, sem marcas, com acabamento brilhante na pintura.",
    "service": "Lavagem premium + acabamento",
    "lines": [
      "Oi! Sou Juliana Rocha, tenho 24 anos e sou designer.",
      "Reparo bastante nos detalhes e não gosto quando ficam marcas de pano ou manchas na pintura.",
      "Quero uma lavagem delicada e um acabamento bem brilhante, sem nenhuma marca."
    ]
  },
  {
    "id": "andre",
    "gender": "male",
    "name": "André Ribeiro",
    "age": 22,
    "occupation": "Estudante de jogos digitais",
    "personality": "Geek e brincalhão",
    "request": "O carro está com respingos de refrigerante e poeira. Preciso de limpeza rápida por dentro e por fora.",
    "service": "Lavagem expressa + limpeza pontual",
    "lines": [
      "Opa! Sou André, tenho 22 anos e estudo jogos digitais.",
      "Teve uma pequena batalha de refrigerante no carro e também juntou poeira durante a semana.",
      "Quero resolver os respingos e dar uma geral por dentro e por fora. Salva meu dia?"
    ]
  },
  {
    "id": "roberto",
    "gender": "male",
    "name": "Roberto Nascimento",
    "age": 63,
    "occupation": "Aposentado",
    "personality": "Experiente e gentil",
    "request": "Quero uma lavagem manual cuidadosa, preservando a pintura e os detalhes do carro.",
    "service": "Lavagem manual cuidadosa",
    "lines": [
      "Muito prazer, sou Roberto. Tenho 63 anos e estou aposentado.",
      "Tenho muito carinho pelo meu carro e prefiro serviços feitos com calma e cuidado.",
      "Gostaria de uma lavagem manual cuidadosa, sem produtos agressivos e preservando a pintura."
    ]
  },
  {
    "id": "helena",
    "gender": "female",
    "name": "Helena Martins",
    "age": 32,
    "occupation": "Empreendedora",
    "personality": "Alegre e comunicativa",
    "request": "Quero uma lavagem completa para deixar meu carro pronto para a semana.",
    "service": "Lavagem completa",
    "lines": [
      "Oi! Sou Helena, tudo bem? Deixei meu carro acumular sujeira durante a semana.",
      "Tenho alguns compromissos e queria o carro bem limpinho e cheiroso.",
      "Pode fazer uma lavagem completa? Quero sair daqui com ele brilhando!"
    ]
  }
];
