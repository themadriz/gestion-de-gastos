import Dexie, { type EntityTable } from 'dexie';

export interface Category {
    id: string;
    name: string;
    group: string;
}

export interface Expense {
    id: string;
    amount: number;
    amountLocal: number;
    exchangeRate: number;
    currency: string;
    description: string;
    type: 'EXPENSE' | 'INCOME';
    date: string; // ISO string
    categoryId: string;
    userId: string;
}

export interface Budget {
    id: string;
    amount: number;
    month: number;
    year: number;
    categoryId: string;
    userId: string;
}

export interface Settings {
    id: string; // 'financialGoal', 'pin', etc
    value: string;
}

const db = new Dexie('ExpenseManagerDB') as Dexie & {
    categories: EntityTable<Category, 'id'>;
    expenses: EntityTable<Expense, 'id'>;
    budgets: EntityTable<Budget, 'id'>;
    settings: EntityTable<Settings, 'id'>;
};

// Schema declaration
db.version(1).stores({
    categories: 'id, name, group',
    expenses: 'id, date, categoryId, userId, type',
    budgets: 'id, categoryId, month, year, userId',
    settings: 'id'
});

export default db;
