// 数据联动服务 - 图表之间联动筛选
import { EventEmitter } from 'events';

export interface FilterCondition {
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'between';
  value: any;
}

export interface LinkageConfig {
  sourceChart: string;
  targetCharts: string[];
  fieldMapping: Record<string, string>;
}

class DataLinkageService extends EventEmitter {
  private filters: Map<string, FilterCondition[]> = new Map();
  private linkages: LinkageConfig[] = [];

  // 注册联动配置
  registerLinkage(config: LinkageConfig): void {
    this.linkages.push(config);
  }

  // 设置筛选条件
  setFilter(chartId: string, conditions: FilterCondition[]): void {
    this.filters.set(chartId, conditions);
    
    // 触发联动
    const linkage = this.linkages.find(l => l.sourceChart === chartId);
    if (linkage) {
      linkage.targetCharts.forEach(targetChart => {
        this.emit('filterChanged', {
          targetChart,
          conditions: this.transformConditions(conditions, linkage.fieldMapping),
        });
      });
    }

    // 广播变化
    this.emit('filterUpdated', { chartId, conditions });
  }

  // 获取当前筛选条件
  getFilters(chartId: string): FilterCondition[] | undefined {
    return this.filters.get(chartId);
  }

  // 获取所有筛选条件（用于数据查询）
  getAllFilters(): FilterCondition[] {
    const allFilters: FilterCondition[] = [];
    this.filters.forEach((conditions) => {
      allFilters.push(...conditions);
    });
    return allFilters;
  }

  // 清除筛选条件
  clearFilter(chartId: string): void {
    this.filters.delete(chartId);
    this.emit('filterCleared', { chartId });
  }

  // 清除所有筛选
  clearAllFilters(): void {
    this.filters.clear();
    this.emit('allFiltersCleared');
  }

  // 转换条件（字段映射）
  private transformConditions(
    conditions: FilterCondition[],
    fieldMapping: Record<string, string>
  ): FilterCondition[] {
    return conditions.map(cond => ({
      ...cond,
      field: fieldMapping[cond.field] || cond.field,
    }));
  }

  // 应用筛选到数据
  applyFilters<T>(data: T[], filters: FilterCondition[]): T[] {
    return data.filter(item => {
      return filters.every(filter => {
        const value = (item as any)[filter.field];
        switch (filter.operator) {
          case 'eq':
            return value === filter.value;
          case 'ne':
            return value !== filter.value;
          case 'gt':
            return value > filter.value;
          case 'lt':
            return value < filter.value;
          case 'gte':
            return value >= filter.value;
          case 'lte':
            return value <= filter.value;
          case 'in':
            return Array.isArray(filter.value) && filter.value.includes(value);
          case 'between':
            return Array.isArray(filter.value) && 
                   value >= filter.value[0] && 
                   value <= filter.value[1];
          default:
            return true;
        }
      });
    });
  }
}

export const dataLinkageService = new DataLinkageService();