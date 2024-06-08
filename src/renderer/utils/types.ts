export type Level = {
  id: number;
  name: string;
  abbrev: string;
  active: boolean;
  nbrClass?: number;
  totalGroups?: number;
};
export type Class = {
  id: number;
  name: string;
  size?: number;
  Level: Level;
  groups: Group[];
};
export type Group = {
  id: number;
  name: string;
  size?: number;
  Class: Class;
};
export type Subject = {
  id: number;
  name: string;
  deletable: boolean;
  studiedBy?: any[];
};
export type Professor = {
  id: number;
  name: string;
  speciality: Subject;
  recruitmentDate: string;
  observation?: string;
  subjects?: Subject[];
};
export type Classroom = {
  id: number;
  name: string;
  size?: number;
  Exam: any;
};
