// Export data to various formats

export const exportToCSV = (data, filename) => {
  if (!data || data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(field => `"${row[field] || ''}"`).join(','))
  ].join('\n');
  
  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
};

export const exportToJSON = (data, filename) => {
  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, `${filename}.json`, 'application/json');
};

export const exportToTXT = (content, filename) => {
  downloadFile(content, `${filename}.txt`, 'text/plain');
};

const downloadFile = (content, filename, type) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportTimezonesComparison = (timezones) => {
  const data = timezones.map(tz => ({
    timezone: tz.timezone,
    date: tz.date,
    time: tz.time,
    formatted: tz.formatted,
    utcOffset: tz.utcOffset,
    isDST: tz.isDST ? 'Yes' : 'No'
  }));
  
  exportToCSV(data, `timezone-comparison-${new Date().toISOString().split('T')[0]}`);
};

export const exportCurrencyData = (data) => {
  exportToJSON(data, `currency-data-${new Date().toISOString().split('T')[0]}`);
};
