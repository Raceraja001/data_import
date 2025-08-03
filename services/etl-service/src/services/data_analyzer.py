"""
Data Analysis Service

This module provides advanced data analysis capabilities for Excel files
including data quality assessment, pattern detection, and recommendations.
"""

import re
from collections import Counter
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple, Union

import pandas as pd
import numpy as np
from dateutil import parser as date_parser
import structlog

from src.core.exceptions import FileProcessingError


logger = structlog.get_logger(__name__)


class DataQualityReport:
    """
    Comprehensive data quality report for a dataset.
    """
    
    def __init__(
        self,
        total_rows: int,
        total_columns: int,
        completeness_score: float,
        consistency_score: float,
        validity_score: float,
        overall_score: float,
        issues: List[Dict[str, Any]],
        recommendations: List[str]
    ):
        self.total_rows = total_rows
        self.total_columns = total_columns
        self.completeness_score = completeness_score
        self.consistency_score = consistency_score
        self.validity_score = validity_score
        self.overall_score = overall_score
        self.issues = issues
        self.recommendations = recommendations
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert report to dictionary representation."""
        return {
            "total_rows": self.total_rows,
            "total_columns": self.total_columns,
            "scores": {
                "completeness": round(self.completeness_score, 2),
                "consistency": round(self.consistency_score, 2),
                "validity": round(self.validity_score, 2),
                "overall": round(self.overall_score, 2)
            },
            "issues": self.issues,
            "recommendations": self.recommendations
        }


class ColumnProfile:
    """
    Detailed profile of a single column including statistics and patterns.
    """
    
    def __init__(
        self,
        name: str,
        data_type: str,
        null_count: int,
        unique_count: int,
        total_count: int,
        min_value: Any = None,
        max_value: Any = None,
        mean_value: Any = None,
        median_value: Any = None,
        mode_value: Any = None,
        std_deviation: Any = None,
        patterns: List[str] = None,
        outliers: List[Any] = None,
        quality_issues: List[str] = None
    ):
        self.name = name
        self.data_type = data_type
        self.null_count = null_count
        self.unique_count = unique_count
        self.total_count = total_count
        self.min_value = min_value
        self.max_value = max_value
        self.mean_value = mean_value
        self.median_value = median_value
        self.mode_value = mode_value
        self.std_deviation = std_deviation
        self.patterns = patterns or []
        self.outliers = outliers or []
        self.quality_issues = quality_issues or []
    
    @property
    def completeness_rate(self) -> float:
        """Calculate completeness rate (non-null percentage)."""
        if self.total_count == 0:
            return 0.0
        return ((self.total_count - self.null_count) / self.total_count) * 100
    
    @property
    def uniqueness_rate(self) -> float:
        """Calculate uniqueness rate."""
        if self.total_count == 0:
            return 0.0
        return (self.unique_count / self.total_count) * 100
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert profile to dictionary representation."""
        return {
            "name": self.name,
            "data_type": self.data_type,
            "statistics": {
                "total_count": self.total_count,
                "null_count": self.null_count,
                "unique_count": self.unique_count,
                "completeness_rate": round(self.completeness_rate, 2),
                "uniqueness_rate": round(self.uniqueness_rate, 2),
                "min_value": str(self.min_value) if self.min_value is not None else None,
                "max_value": str(self.max_value) if self.max_value is not None else None,
                "mean_value": str(self.mean_value) if self.mean_value is not None else None,
                "median_value": str(self.median_value) if self.median_value is not None else None,
                "mode_value": str(self.mode_value) if self.mode_value is not None else None,
                "std_deviation": str(self.std_deviation) if self.std_deviation is not None else None
            },
            "patterns": self.patterns,
            "outliers": [str(x) for x in self.outliers],
            "quality_issues": self.quality_issues
        }


class DataAnalyzerService:
    """
    Advanced data analysis service for Excel files.
    
    Provides comprehensive data profiling, quality assessment,
    and pattern detection capabilities.
    """
    
    def __init__(self):
        """Initialize the data analyzer service."""
        self.email_pattern = re.compile(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
        self.phone_pattern = re.compile(r'^[\+]?[1-9]?[\d\s\-\(\)]{7,15}$')
        self.url_pattern = re.compile(r'^https?://[^\s/$.?#].[^\s]*$', re.IGNORECASE)
        self.date_patterns = [
            r'^\d{4}-\d{2}-\d{2}$',  # YYYY-MM-DD
            r'^\d{2}/\d{2}/\d{4}$',  # MM/DD/YYYY
            r'^\d{2}-\d{2}-\d{4}$',  # MM-DD-YYYY
            r'^\d{1,2}/\d{1,2}/\d{4}$',  # M/D/YYYY
        ]
    
    async def analyze_dataframe(self, df: pd.DataFrame, file_name: str) -> DataQualityReport:
        """
        Perform comprehensive analysis of a DataFrame.
        
        Args:
            df: Pandas DataFrame to analyze
            file_name: Name of the source file
            
        Returns:
            DataQualityReport: Comprehensive quality report
        """
        try:
            logger.info("Starting data analysis", file_name=file_name, shape=df.shape)
            
            # Basic statistics
            total_rows, total_columns = df.shape
            
            # Analyze each column
            column_profiles = []
            for column_name in df.columns:
                profile = await self._analyze_column(df[column_name], str(column_name))
                column_profiles.append(profile)
            
            # Calculate quality scores
            completeness_score = self._calculate_completeness_score(column_profiles)
            consistency_score = self._calculate_consistency_score(column_profiles)
            validity_score = self._calculate_validity_score(column_profiles)
            overall_score = (completeness_score + consistency_score + validity_score) / 3
            
            # Identify issues and recommendations
            issues = self._identify_issues(column_profiles, df)
            recommendations = self._generate_recommendations(column_profiles, issues)
            
            report = DataQualityReport(
                total_rows=total_rows,
                total_columns=total_columns,
                completeness_score=completeness_score,
                consistency_score=consistency_score,
                validity_score=validity_score,
                overall_score=overall_score,
                issues=issues,
                recommendations=recommendations
            )
            
            logger.info(
                "Data analysis completed",
                file_name=file_name,
                overall_score=overall_score,
                issues_count=len(issues)
            )
            
            return report
            
        except Exception as e:
            logger.error("Data analysis failed", error=str(e), file_name=file_name)
            raise FileProcessingError(
                message=f"Failed to analyze data: {str(e)}",
                file_name=file_name
            )
    
    async def _analyze_column(self, series: pd.Series, column_name: str) -> ColumnProfile:
        """
        Analyze a single column and create a detailed profile.
        
        Args:
            series: Pandas Series to analyze
            column_name: Name of the column
            
        Returns:
            ColumnProfile: Detailed column profile
        """
        # Basic statistics
        total_count = len(series)
        null_count = series.isnull().sum()
        unique_count = series.nunique()
        
        # Detect data type
        data_type = self._detect_advanced_data_type(series)
        
        # Statistical measures
        min_value = max_value = mean_value = median_value = mode_value = std_deviation = None
        
        if pd.api.types.is_numeric_dtype(series):
            non_null_series = series.dropna()
            if len(non_null_series) > 0:
                min_value = non_null_series.min()
                max_value = non_null_series.max()
                mean_value = non_null_series.mean()
                median_value = non_null_series.median()
                std_deviation = non_null_series.std()
                mode_values = non_null_series.mode()
                mode_value = mode_values.iloc[0] if len(mode_values) > 0 else None
        
        # Pattern detection
        patterns = self._detect_patterns(series)
        
        # Outlier detection
        outliers = self._detect_outliers(series)
        
        # Quality issues
        quality_issues = self._identify_column_issues(series, data_type)
        
        return ColumnProfile(
            name=column_name,
            data_type=data_type,
            null_count=int(null_count),
            unique_count=int(unique_count),
            total_count=total_count,
            min_value=min_value,
            max_value=max_value,
            mean_value=mean_value,
            median_value=median_value,
            mode_value=mode_value,
            std_deviation=std_deviation,
            patterns=patterns,
            outliers=outliers,
            quality_issues=quality_issues
        )
    
    def _detect_advanced_data_type(self, series: pd.Series) -> str:
        """
        Detect advanced data type with pattern recognition.
        
        Args:
            series: Pandas Series to analyze
            
        Returns:
            str: Detected data type
        """
        non_null_series = series.dropna()
        
        if len(non_null_series) == 0:
            return "empty"
        
        # Check for boolean
        if non_null_series.dtype == bool:
            return "boolean"
        
        # Check for numeric types
        if pd.api.types.is_numeric_dtype(non_null_series):
            if pd.api.types.is_integer_dtype(non_null_series):
                return "integer"
            else:
                return "decimal"
        
        # Check for datetime
        if pd.api.types.is_datetime64_any_dtype(non_null_series):
            return "datetime"
        
        # Pattern-based detection for string data
        if non_null_series.dtype == object:
            sample_values = non_null_series.head(min(100, len(non_null_series))).astype(str)
            
            # Email detection
            email_count = sum(1 for val in sample_values if self.email_pattern.match(val))
            if email_count > len(sample_values) * 0.7:
                return "email"
            
            # Phone detection
            phone_count = sum(1 for val in sample_values if self.phone_pattern.match(val))
            if phone_count > len(sample_values) * 0.7:
                return "phone"
            
            # URL detection
            url_count = sum(1 for val in sample_values if self.url_pattern.match(val))
            if url_count > len(sample_values) * 0.7:
                return "url"
            
            # Date detection
            date_count = 0
            for val in sample_values:
                try:
                    date_parser.parse(val)
                    date_count += 1
                except (ValueError, TypeError):
                    pass
            
            if date_count > len(sample_values) * 0.7:
                return "date"
            
            # Check for categorical data
            if unique_count := non_null_series.nunique():
                if unique_count < len(non_null_series) * 0.1 and unique_count < 50:
                    return "categorical"
        
        return "string"
    
    def _detect_patterns(self, series: pd.Series) -> List[str]:
        """
        Detect common patterns in string data.
        
        Args:
            series: Pandas Series to analyze
            
        Returns:
            List of detected patterns
        """
        patterns = []
        
        if series.dtype != object:
            return patterns
        
        non_null_series = series.dropna().astype(str)
        if len(non_null_series) == 0:
            return patterns
        
        sample_values = non_null_series.head(min(50, len(non_null_series)))
        
        # Common patterns
        pattern_checks = [
            (r'^[A-Z]{2,3}-\d{3,6}$', 'ID_CODE'),
            (r'^\d{4}-\d{2}-\d{2}$', 'DATE_ISO'),
            (r'^\d{2}/\d{2}/\d{4}$', 'DATE_US'),
            (r'^\$\d+\.?\d*$', 'CURRENCY_USD'),
            (r'^\d+%$', 'PERCENTAGE'),
            (r'^[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}$', 'IBAN'),
            (r'^\d{3}-\d{2}-\d{4}$', 'SSN'),
            (r'^[A-Z]{1,2}\d{1,4}\s?\d[A-Z]{2}$', 'UK_POSTCODE'),
            (r'^\d{5}(-\d{4})?$', 'US_ZIPCODE'),
        ]
        
        for pattern, name in pattern_checks:
            matches = sum(1 for val in sample_values if re.match(pattern, val))
            if matches > len(sample_values) * 0.8:
                patterns.append(name)
        
        return patterns
    
    def _detect_outliers(self, series: pd.Series, threshold: float = 3.0) -> List[Any]:
        """
        Detect outliers using statistical methods.
        
        Args:
            series: Pandas Series to analyze
            threshold: Z-score threshold for outlier detection
            
        Returns:
            List of outlier values
        """
        outliers = []
        
        if not pd.api.types.is_numeric_dtype(series):
            return outliers
        
        non_null_series = series.dropna()
        if len(non_null_series) < 10:  # Need sufficient data
            return outliers
        
        # Z-score method
        z_scores = np.abs((non_null_series - non_null_series.mean()) / non_null_series.std())
        outlier_indices = z_scores > threshold
        
        if outlier_indices.any():
            outlier_values = non_null_series[outlier_indices].tolist()
            # Limit to top 10 outliers
            outliers = sorted(set(outlier_values))[:10]
        
        return outliers
    
    def _identify_column_issues(self, series: pd.Series, data_type: str) -> List[str]:
        """
        Identify quality issues in a column.
        
        Args:
            series: Pandas Series to analyze
            data_type: Detected data type
            
        Returns:
            List of quality issues
        """
        issues = []
        
        total_count = len(series)
        null_count = series.isnull().sum()
        
        # High null rate
        if null_count > total_count * 0.5:
            issues.append("HIGH_NULL_RATE")
        
        # Low uniqueness for non-categorical data
        unique_count = series.nunique()
        if data_type not in ["categorical", "boolean"] and unique_count < total_count * 0.1:
            issues.append("LOW_UNIQUENESS")
        
        # Mixed data types
        if data_type == "string":
            non_null_series = series.dropna()
            if len(non_null_series) > 0:
                # Check for mixed numeric and string
                numeric_count = 0
                for val in non_null_series.head(100):
                    try:
                        float(str(val))
                        numeric_count += 1
                    except (ValueError, TypeError):
                        pass
                
                if 0.1 < numeric_count / len(non_null_series.head(100)) < 0.9:
                    issues.append("MIXED_DATA_TYPES")
        
        # Inconsistent formatting
        if data_type in ["email", "phone", "date"]:
            non_null_series = series.dropna().astype(str)
            if len(non_null_series) > 1:
                # Check format consistency
                formats = set()
                for val in non_null_series.head(50):
                    if data_type == "date":
                        # Detect date format
                        for pattern in self.date_patterns:
                            if re.match(pattern, val):
                                formats.add(pattern)
                                break
                
                if len(formats) > 1:
                    issues.append("INCONSISTENT_FORMAT")
        
        return issues
    
    def _calculate_completeness_score(self, profiles: List[ColumnProfile]) -> float:
        """Calculate overall completeness score."""
        if not profiles:
            return 0.0
        
        total_completeness = sum(profile.completeness_rate for profile in profiles)
        return total_completeness / len(profiles)
    
    def _calculate_consistency_score(self, profiles: List[ColumnProfile]) -> float:
        """Calculate overall consistency score."""
        if not profiles:
            return 0.0
        
        consistency_scores = []
        for profile in profiles:
            # Penalize inconsistent formatting and mixed data types
            score = 100.0
            if "INCONSISTENT_FORMAT" in profile.quality_issues:
                score -= 30
            if "MIXED_DATA_TYPES" in profile.quality_issues:
                score -= 40
            consistency_scores.append(max(0, score))
        
        return sum(consistency_scores) / len(consistency_scores)
    
    def _calculate_validity_score(self, profiles: List[ColumnProfile]) -> float:
        """Calculate overall validity score."""
        if not profiles:
            return 0.0
        
        validity_scores = []
        for profile in profiles:
            # Base score on data type detection and pattern matching
            score = 100.0
            if profile.data_type == "string" and not profile.patterns:
                score -= 20  # Unstructured text
            if len(profile.outliers) > 0:
                score -= min(30, len(profile.outliers) * 3)  # Penalize outliers
            validity_scores.append(max(0, score))
        
        return sum(validity_scores) / len(validity_scores)
    
    def _identify_issues(self, profiles: List[ColumnProfile], df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Identify dataset-level issues."""
        issues = []
        
        # Column-level issues
        for profile in profiles:
            for issue in profile.quality_issues:
                issues.append({
                    "type": "column_issue",
                    "severity": "medium",
                    "column": profile.name,
                    "issue": issue,
                    "description": self._get_issue_description(issue)
                })
        
        # Dataset-level issues
        if len(df) < 10:
            issues.append({
                "type": "dataset_issue",
                "severity": "high",
                "issue": "INSUFFICIENT_DATA",
                "description": "Dataset has very few rows, which may affect analysis quality"
            })
        
        # Check for duplicate rows
        duplicate_count = df.duplicated().sum()
        if duplicate_count > 0:
            issues.append({
                "type": "dataset_issue",
                "severity": "medium",
                "issue": "DUPLICATE_ROWS",
                "description": f"Found {duplicate_count} duplicate rows in the dataset"
            })
        
        return issues
    
    def _generate_recommendations(self, profiles: List[ColumnProfile], issues: List[Dict[str, Any]]) -> List[str]:
        """Generate recommendations based on analysis."""
        recommendations = []
        
        # High null rate recommendations
        high_null_columns = [p.name for p in profiles if "HIGH_NULL_RATE" in p.quality_issues]
        if high_null_columns:
            recommendations.append(
                f"Consider removing or imputing missing values in columns: {', '.join(high_null_columns)}"
            )
        
        # Mixed data type recommendations
        mixed_type_columns = [p.name for p in profiles if "MIXED_DATA_TYPES" in p.quality_issues]
        if mixed_type_columns:
            recommendations.append(
                f"Clean and standardize data types in columns: {', '.join(mixed_type_columns)}"
            )
        
        # Inconsistent format recommendations
        inconsistent_columns = [p.name for p in profiles if "INCONSISTENT_FORMAT" in p.quality_issues]
        if inconsistent_columns:
            recommendations.append(
                f"Standardize formatting in columns: {', '.join(inconsistent_columns)}"
            )
        
        # Outlier recommendations
        outlier_columns = [p.name for p in profiles if p.outliers]
        if outlier_columns:
            recommendations.append(
                f"Review and validate outliers in columns: {', '.join(outlier_columns)}"
            )
        
        # General recommendations
        if any("DUPLICATE_ROWS" in issue.get("issue", "") for issue in issues):
            recommendations.append("Remove duplicate rows to improve data quality")
        
        if not recommendations:
            recommendations.append("Data quality looks good! No major issues detected.")
        
        return recommendations
    
    def _get_issue_description(self, issue: str) -> str:
        """Get human-readable description for an issue."""
        descriptions = {
            "HIGH_NULL_RATE": "Column has more than 50% missing values",
            "LOW_UNIQUENESS": "Column has very few unique values",
            "MIXED_DATA_TYPES": "Column contains mixed data types",
            "INCONSISTENT_FORMAT": "Column has inconsistent formatting",
            "INSUFFICIENT_DATA": "Dataset has insufficient data for reliable analysis"
        }
        return descriptions.get(issue, "Unknown issue")


# Global data analyzer service instance
data_analyzer_service = DataAnalyzerService()