import { useRef, useState } from "react";
import {
  BookOpenText,
  Check,
  Download,
  LayoutTemplate,
  Plus,
  Trash2,
  Upload,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  parseDirectoryImport,
  templateOptions,
  type DirectorySettings,
  type ProtocolTemplate,
} from "@/lib/notes-protocol";
import { cn } from "@/lib/utils";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: DirectorySettings;
  onChange: (settings: DirectorySettings) => void;
}

export function SettingsDialog({ open, onOpenChange, settings, onChange }: SettingsDialogProps) {
  const [employeeName, setEmployeeName] = useState("");
  const [employeeRole, setEmployeeRole] = useState("");
  const [term, setTerm] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const addEmployee = () => {
    const name = employeeName.trim();
    if (!name) {
      toast.error("Введите ФИО сотрудника.");
      return;
    }
    if (settings.employees.some((employee) => employee.name.toLowerCase() === name.toLowerCase())) {
      toast.error("Такой сотрудник уже есть в справочнике.");
      return;
    }

    onChange({
      ...settings,
      employees: [
        ...settings.employees,
        { id: crypto.randomUUID(), name, role: employeeRole.trim() },
      ],
    });
    setEmployeeName("");
    setEmployeeRole("");
    toast.success("Сотрудник добавлен в справочник.");
  };

  const addTerm = () => {
    const value = term.trim();
    if (!value) {
      toast.error("Введите термин или аббревиатуру.");
      return;
    }
    if (settings.terms.some((item) => item.toLowerCase() === value.toLowerCase())) {
      toast.error("Такой термин уже есть в словаре.");
      return;
    }

    onChange({ ...settings, terms: [...settings.terms, value] });
    setTerm("");
  };

  const exportDirectory = () => {
    const payload = {
      app: "Протокол-Сборщик",
      version: 1,
      exportedAt: new Date().toISOString(),
      directory: settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `spravochnik-protokol-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    toast.success("Справочник экспортирован в JSON.");
  };

  const importDirectory = async (file: File | undefined) => {
    if (!file) return;
    try {
      const imported = parseDirectoryImport(await file.text());
      onChange(imported);
      toast.success(
        `Справочник импортирован: ${imported.employees.length} сотрудников, ${imported.terms.length} терминов.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Не удалось импортировать: ${error.message}`
          : "Не удалось импортировать справочник.",
      );
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(780px,92dvh)] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-xl p-0">
        <DialogHeader className="shrink-0 border-b px-5 py-5 pr-12 sm:px-7">
          <DialogTitle className="text-xl">Справочник команды и настройки</DialogTitle>
          <DialogDescription className="mt-1.5 leading-5">
            Единые имена, термины и формат протокола для всей команды. Экспортируйте справочник, чтобы сохранить его после закрытия приложения.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="team" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="grid h-auto w-full shrink-0 grid-cols-3 rounded-none border-b bg-muted/60 p-0">
            <TabsTrigger
              value="team"
              className="h-12 gap-2 rounded-none border-b-2 border-transparent px-2 data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:shadow-none"
            >
              <UsersRound className="hidden h-4 w-4 sm:block" aria-hidden="true" />
              Сотрудники
            </TabsTrigger>
            <TabsTrigger
              value="terms"
              className="h-12 gap-2 rounded-none border-b-2 border-transparent px-2 data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:shadow-none"
            >
              <BookOpenText className="hidden h-4 w-4 sm:block" aria-hidden="true" />
              Термины
            </TabsTrigger>
            <TabsTrigger
              value="format"
              className="h-12 gap-2 rounded-none border-b-2 border-transparent px-2 data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:shadow-none"
            >
              <LayoutTemplate className="hidden h-4 w-4 sm:block" aria-hidden="true" />
              Формат
            </TabsTrigger>
          </TabsList>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <TabsContent value="team" className="m-0 p-5 sm:p-7">
              <div className="rounded-lg border bg-muted/35 p-4">
                <h3 className="text-sm font-semibold">Новый сотрудник</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="employee-name" className="mb-1.5 block text-xs font-medium">
                      ФИО
                    </label>
                    <Input
                      id="employee-name"
                      value={employeeName}
                      onChange={(event) => setEmployeeName(event.target.value)}
                      placeholder="Например, Иванова Анна Сергеевна"
                      className="h-11 bg-card"
                      onKeyDown={(event) => {
                        if (event.key === "Enter") addEmployee();
                      }}
                    />
                  </div>
                  <div>
                    <label htmlFor="employee-role" className="mb-1.5 block text-xs font-medium">
                      Должность
                    </label>
                    <Input
                      id="employee-role"
                      value={employeeRole}
                      onChange={(event) => setEmployeeRole(event.target.value)}
                      placeholder="Руководитель проекта"
                      className="h-11 bg-card"
                      onKeyDown={(event) => {
                        if (event.key === "Enter") addEmployee();
                      }}
                    />
                  </div>
                </div>
                <Button type="button" className="mt-3 h-10" onClick={addEmployee}>
                  <Plus aria-hidden="true" />
                  Добавить сотрудника
                </Button>
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-semibold">Список сотрудников · {settings.employees.length}</h3>
                {settings.employees.length === 0 ? (
                  <div className="mt-3 rounded-lg border border-dashed px-4 py-8 text-center">
                    <UsersRound className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      Добавьте команду, чтобы выбирать участников одним нажатием.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-border rounded-lg border">
                    {settings.employees.map((employee) => (
                      <li key={employee.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{employee.name}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {employee.role || "Должность не указана"}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          aria-label={`Удалить сотрудника ${employee.name}`}
                          onClick={() =>
                            onChange({
                              ...settings,
                              employees: settings.employees.filter((item) => item.id !== employee.id),
                            })
                          }
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </TabsContent>

            <TabsContent value="terms" className="m-0 p-5 sm:p-7">
              <h3 className="text-sm font-semibold">Словарь терминов</h3>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                Названия продуктов, модели техники, отделы и аббревиатуры попадут в промпт без искажений.
              </p>
              <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input
                  aria-label="Новый термин"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Введите термин или аббревиатуру"
                  className="h-11"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addTerm();
                  }}
                />
                <Button type="button" aria-label="Добавить термин" className="h-11 px-3 sm:px-4" onClick={addTerm}>
                  <Plus aria-hidden="true" />
                  <span className="hidden sm:inline">Добавить</span>
                </Button>
              </div>

              {settings.terms.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed px-4 py-10 text-center">
                  <BookOpenText className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-sm text-muted-foreground">Словарь пока пуст.</p>
                </div>
              ) : (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Добавленные термины">
                  {settings.terms.map((item) => (
                    <li
                      key={item}
                      className="inline-flex max-w-full items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm"
                    >
                      <span className="break-all">{item}</span>
                      <button
                        type="button"
                        className="shrink-0 rounded-sm text-muted-foreground hover:text-destructive focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Удалить термин ${item}`}
                        onClick={() =>
                          onChange({ ...settings, terms: settings.terms.filter((value) => value !== item) })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="format" className="m-0 p-5 sm:p-7">
              <h3 className="text-sm font-semibold">Формат итогового протокола</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Этот шаблон будет указан в инструкции для нейросети.
              </p>
              <div className="mt-5 space-y-3" role="radiogroup" aria-label="Шаблон протокола">
                {templateOptions.map((option) => {
                  const selected = settings.template === option.id;
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring",
                        selected ? "border-primary bg-accent/60" : "bg-card hover:bg-muted/50",
                      )}
                    >
                      <input
                        type="radio"
                        name="protocol-template"
                        value={option.id}
                        checked={selected}
                        onChange={() =>
                          onChange({ ...settings, template: option.id as ProtocolTemplate })
                        }
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border",
                          selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                        )}
                        aria-hidden="true"
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{option.title}</span>
                        <span className="mt-1 block text-xs font-medium text-primary">
                          {option.shortTitle}
                        </span>
                        <span className="mt-1.5 block text-sm leading-5 text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <div className="flex shrink-0 flex-col gap-2 border-t bg-muted/35 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Файл справочника JSON"
            onChange={(event) => void importDirectory(event.target.files?.[0])}
          />
          <Button type="button" variant="outline" onClick={() => importRef.current?.click()}>
            <Upload aria-hidden="true" />
            Импортировать справочник
          </Button>
          <Button type="button" variant="secondary" onClick={exportDirectory}>
            <Download aria-hidden="true" />
            Экспортировать справочник (JSON)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
