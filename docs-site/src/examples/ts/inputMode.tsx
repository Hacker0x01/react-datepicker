const InputMode = () => {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  return (
    <DatePicker
      selected={selectedDate}
      onChange={setSelectedDate}
      inputMode="none"
      placeholderText="Select a date"
    />
  );
};

render(InputMode);
