export type ProductionUserSeed = {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'MODERATOR';
};

function required(environment: NodeJS.ProcessEnv, name: string): string {
  const value = environment[name]?.trim();
  if (!value) throw new Error(`Variável de ambiente obrigatória: ${name}`);
  return value;
}

export function productionUsers(
  environment: NodeJS.ProcessEnv,
): ProductionUserSeed[] {
  return [
    {
      name: 'Administrador do Sistema',
      email: required(environment, 'PRODUCTION_ADMIN_EMAIL'),
      password: required(environment, 'PRODUCTION_ADMIN_PASSWORD'),
      role: 'ADMIN',
    },
    {
      name: 'Moderador de Ocorrências',
      email: required(environment, 'PRODUCTION_MODERATOR_EMAIL'),
      password: required(environment, 'PRODUCTION_MODERATOR_PASSWORD'),
      role: 'MODERATOR',
    },
  ];
}
